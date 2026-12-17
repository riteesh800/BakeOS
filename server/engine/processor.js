import { formatItemsSummary, recalculateOrderBill } from './billing.js';
import {
  ACTIVE_ORDER_STATUSES,
  DOCUMENTED_ASSUMPTIONS,
  REPEAT_CUSTOMERS,
  STATUS_CANCELLED,
  STATUS_INQUIRY,
  STATUS_PENDING_CAPACITY,
  STATUS_REJECTED_NOTICE,
  STATUS_UNCERTAIN,
} from './config.js';
import { formatClockTime12h, formatDisplayDate, normalizeCustomerName, parseWhatsappText } from './parser.js';
import { buildBakingPlansAndFlagCapacity, evaluateOrderStatusAndNotice } from './planner.js';
import { generateCustomerReplies } from './replies.js';

function normalizeBodyForDup(body) {
  return body
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function orderSignature(order) {
  const itemsSig = [...order.items]
    .map((i) => `${i.product}:${Number(i.quantity.toFixed(2))}:${i.eggless}`)
    .sort()
    .join('|');
  return [
    order.customer.toLowerCase(),
    itemsSig,
    order.deliveryDate || '',
    order.fulfillmentMethod || '',
    (order.deliveryLocation || '').toLowerCase(),
  ].join('::');
}

function findLatestModifiableOrder(orders, customerKey) {
  for (let i = orders.length - 1; i >= 0; i -= 1) {
    const o = orders[i];
    if (o.customer.toLowerCase() === customerKey && o.status !== STATUS_CANCELLED && o.status !== STATUS_REJECTED_NOTICE) {
      return o;
    }
  }
  return null;
}

function applyModifications(order, msg) {
  let itemsOrDateChanged = false;

  for (const mod of msg.modifications) {
    if (mod.type === 'set_quantity') {
      let updated = false;
      for (const item of order.items) {
        if (item.product === mod.product) {
          if (mod.quantity > item.quantity) itemsOrDateChanged = true;
          item.quantity = mod.quantity;
          updated = true;
          break;
        }
      }
      if (!updated) {
        order.items.push({
          product: mod.product,
          category: mod.category,
          quantity: mod.quantity,
          unit: mod.unit,
          eggless: false,
          baseAmount: 0,
          surchargeAmount: 0,
          lineTotal: 0,
        });
        itemsOrDateChanged = true;
      }
      order.flags.push(`Modified ${mod.product} quantity to ${mod.quantity} (Msg #${msg.messageId})`);
    } else if (mod.type === 'set_eggless') {
      for (const item of order.items) {
        if (item.category === 'cake') item.eggless = true;
      }
      order.flags.push(`Updated cake to Eggless (Msg #${msg.messageId})`);
    } else if (mod.type === 'set_cake_weight') {
      const cakes = order.items.filter((i) => i.category === 'cake');
      if (cakes.length === 1) {
        if (mod.quantity > cakes[0].quantity) itemsOrDateChanged = true;
        cakes[0].quantity = mod.quantity;
        order.flags.push(`Updated ${cakes[0].product} weight to ${mod.quantity} kg (Msg #${msg.messageId})`);
      }
    } else if (mod.type === 'add_items') {
      for (const newItem of mod.items) {
        const existing = order.items.find(
          (i) => i.product === newItem.product && i.eggless === newItem.eggless
        );
        if (existing) {
          existing.quantity += newItem.quantity;
        } else {
          order.items.push({ ...newItem });
        }
        itemsOrDateChanged = true;
      }
      order.flags.push(`Added item(s) via Msg #${msg.messageId}`);
    }
  }

  if (msg.targetDate !== null && msg.targetDate !== order.deliveryDate) {
    order.deliveryDate = msg.targetDate;
    itemsOrDateChanged = true;
    order.flags.push(`Updated date to ${formatDisplayDate(msg.targetDate)} (Msg #${msg.messageId})`);
  }

  if (msg.targetTime !== null) {
    order.deliveryTime = msg.targetTime;
    order.timeWindow = null;
    order.flags.push(`Confirmed time ${formatClockTime12h(msg.targetTime)} (Msg #${msg.messageId})`);
  } else if (msg.timeWindow !== null) {
    order.timeWindow = msg.timeWindow;
  }

  if (msg.fulfillmentMethod !== null) {
    order.fulfillmentMethod = msg.fulfillmentMethod;
    if (msg.fulfillmentMethod === 'Pickup') {
      order.deliveryLocation = null;
    } else if (msg.deliveryLocation) {
      order.deliveryLocation = msg.deliveryLocation;
    }
  }

  if (msg.paymentAmount > 0) {
    order.amountPaid = Math.round((order.amountPaid + msg.paymentAmount) * 100) / 100;
    if (msg.paymentMethod) order.paymentMethod = msg.paymentMethod;
  }

  return itemsOrDateChanged;
}

function finalizeOrderDisplayFields(order) {
  order.itemsSummary = formatItemsSummary(order.items);
  order.fulfillmentSummary = !order.fulfillmentMethod
    ? 'Unspecified'
    : order.fulfillmentMethod === 'Delivery' && order.deliveryLocation
    ? `Delivery (${order.deliveryLocation})`
    : order.fulfillmentMethod;
  order.deliveryDateDisplay = order.deliveryDate ? formatDisplayDate(order.deliveryDate, true) : 'Unspecified';
  order.timeSlotDisplay = !order.deliveryDate
    ? 'Unspecified'
    : order.deliveryTime
    ? formatClockTime12h(order.deliveryTime)
    : order.timeWindow
    ? `${order.timeWindow[0].toUpperCase()}${order.timeWindow.slice(1)} (Confirm exact time)`
    : 'Time confirmation needed';
  const latestRaw = order.rawMessages[order.rawMessages.length - 1] || '';
  const parts = latestRaw.split(':');
  order.latestMessagePreview = parts.length >= 3 ? parts.slice(2).join(':').trim() : latestRaw;
  return order;
}

export function processWhatsappTranscript(rawText, defaultDate = '2026-12-16', answeredKeysList = []) {
  const answeredKeys = new Set(answeredKeysList);
  const parsedMessages = parseWhatsappText(rawText, defaultDate);

  const orders = [];
  const noticeRefByOrder = new Map();
  const unrecognizedByOrder = new Map();
  const seenBodiesByCustomer = new Map();
  let seq = 1;

  for (const msg of parsedMessages) {
    const custName = normalizeCustomerName(msg.sender);
    const custKey = custName.toLowerCase();
    const isRepeat = Boolean(REPEAT_CUSTOMERS[custKey]);

    // 1. Duplicate check
    const normBody = normalizeBodyForDup(msg.body);
    if (seenBodiesByCustomer.has(custKey)) {
      const prev = seenBodiesByCustomer.get(custKey);
      if (
        normBody === prev.normBody &&
        prev.order.status !== STATUS_CANCELLED &&
        prev.order.status !== STATUS_REJECTED_NOTICE
      ) {
        msg.intent = 'duplicate';
        msg.flags = [`Duplicate of Msg #${prev.msgId} — not counted twice`];
        msg.notes = `Identical duplicate of Msg #${prev.msgId}; flagged for confirmation`;
        prev.order.duplicateFlagged = true;
        prev.order.duplicateMessageIds.push(msg.messageId);
        prev.order.sourceMessageIds.push(msg.messageId);
        prev.order.rawMessages.push(msg.rawLine);
        prev.order.updatedAt = msg.timestamp;
        prev.order.flags.push(`Duplicate Msg #${msg.messageId} ignored (matches Msg #${prev.msgId})`);
        evaluateOrderStatusAndNotice(
          prev.order,
          noticeRefByOrder.get(prev.order.orderId),
          unrecognizedByOrder.get(prev.order.orderId)
        );
        recalculateOrderBill(prev.order);
        continue;
      }
    }

    // 2. Cancellation
    if (msg.intent === 'cancellation') {
      const targetOrder = findLatestModifiableOrder(orders, custKey);
      if (targetOrder) {
        targetOrder.status = STATUS_CANCELLED;
        targetOrder.updatedAt = msg.timestamp;
        targetOrder.sourceMessageIds.push(msg.messageId);
        targetOrder.rawMessages.push(msg.rawLine);
        targetOrder.flags.push(`Cancelled via Msg #${msg.messageId} at ${msg.msgTime}`);
        evaluateOrderStatusAndNotice(targetOrder, noticeRefByOrder.get(targetOrder.orderId));
        recalculateOrderBill(targetOrder);
        continue;
      }
      msg.intent = 'uncertain';
      msg.flags.push('Cancellation received but no active order found');
    }

    // 3. Payment update
    if (msg.intent === 'payment') {
      const targetOrder = findLatestModifiableOrder(orders, custKey);
      if (targetOrder) {
        recalculateOrderBill(targetOrder);
        if (msg.paymentFull) {
          targetOrder.amountPaid = targetOrder.totalBill;
          if (msg.paymentMethod && (!targetOrder.paymentMethod || targetOrder.paymentMethod === 'Full Settlement')) {
            targetOrder.paymentMethod = msg.paymentMethod;
          }
          targetOrder.flags.push(`Full payment settled (₹${targetOrder.totalBill.toLocaleString('en-IN')}) via Msg #${msg.messageId}`);
        } else {
          targetOrder.amountPaid = Math.round((targetOrder.amountPaid + msg.paymentAmount) * 100) / 100;
          if (msg.paymentMethod) targetOrder.paymentMethod = msg.paymentMethod;
          targetOrder.flags.push(
            `Paid ₹${msg.paymentAmount.toLocaleString('en-IN')}${msg.paymentMethod ? ` via ${msg.paymentMethod}` : ''} (Msg #${msg.messageId})`
          );
        }
        targetOrder.updatedAt = msg.timestamp;
        targetOrder.sourceMessageIds.push(msg.messageId);
        targetOrder.rawMessages.push(msg.rawLine);
        recalculateOrderBill(targetOrder);
        continue;
      }
      msg.intent = 'uncertain';
      msg.flags.push('Payment received but no active order found for customer');
    }

    // 4. Modification
    if (msg.intent === 'modification') {
      const targetOrder = findLatestModifiableOrder(orders, custKey);
      if (targetOrder) {
        const changedCore = applyModifications(targetOrder, msg);
        targetOrder.updatedAt = msg.timestamp;
        targetOrder.sourceMessageIds.push(msg.messageId);
        targetOrder.rawMessages.push(msg.rawLine);
        if (changedCore) {
          noticeRefByOrder.set(targetOrder.orderId, msg.timestampMs);
        }
        evaluateOrderStatusAndNotice(
          targetOrder,
          noticeRefByOrder.get(targetOrder.orderId),
          unrecognizedByOrder.get(targetOrder.orderId)
        );
        recalculateOrderBill(targetOrder);
        continue;
      }
      msg.intent = 'uncertain';
      msg.flags.push('Modification received but no prior order found for customer');
    }

    // 5. Resolve prior empty uncertain order when clarified later
    let priorUncertain = null;
    for (let i = orders.length - 1; i >= 0; i -= 1) {
      const o = orders[i];
      if (o.customer.toLowerCase() === custKey && o.status === STATUS_UNCERTAIN && o.items.length === 0) {
        priorUncertain = o;
        break;
      }
    }
    if (msg.intent === 'new_order' && priorUncertain && msg.items.length > 0) {
      priorUncertain.items = msg.items.map((it) => ({ ...it }));
      priorUncertain.deliveryDate = msg.targetDate;
      priorUncertain.deliveryTime = msg.targetTime;
      priorUncertain.timeWindow = msg.timeWindow;
      priorUncertain.fulfillmentMethod = msg.fulfillmentMethod;
      priorUncertain.deliveryLocation = msg.deliveryLocation;
      if (msg.paymentAmount > 0) {
        priorUncertain.amountPaid = Math.round((priorUncertain.amountPaid + msg.paymentAmount) * 100) / 100;
        if (msg.paymentMethod) priorUncertain.paymentMethod = msg.paymentMethod;
      }
      priorUncertain.updatedAt = msg.timestamp;
      priorUncertain.sourceMessageIds.push(msg.messageId);
      priorUncertain.rawMessages.push(msg.rawLine);
      priorUncertain.flags = [...msg.flags, `Clarified via Msg #${msg.messageId}`];
      priorUncertain.status = '';
      noticeRefByOrder.set(priorUncertain.orderId, msg.timestampMs);
      unrecognizedByOrder.set(priorUncertain.orderId, msg.hasUnrecognizedItems);
      evaluateOrderStatusAndNotice(priorUncertain, msg.timestampMs, msg.hasUnrecognizedItems);
      recalculateOrderBill(priorUncertain);
      seenBodiesByCustomer.set(custKey, { msgId: msg.messageId, normBody, order: priorUncertain });
      continue;
    }

    // 6. New order / inquiry / uncertain
    const orderId = `ORD-${String(seq).padStart(3, '0')}`;
    seq += 1;
    const initialStatus =
      msg.intent === 'inquiry' ? STATUS_INQUIRY : msg.intent === 'uncertain' ? STATUS_UNCERTAIN : '';

    const newOrder = {
      orderId,
      customer: custName,
      isRepeatCustomer: isRepeat,
      createdAt: msg.timestamp,
      createdAtMs: msg.timestampMs,
      createdDateDisplay: `${formatDisplayDate(msg.msgDate, false)} ${msg.msgTime}`,
      updatedAt: msg.timestamp,
      sourceMessageIds: [msg.messageId],
      items: msg.items.map((it) => ({ ...it })),
      deliveryDate: msg.targetDate,
      deliveryTime: msg.targetTime,
      timeWindow: msg.timeWindow,
      fulfillmentMethod: msg.fulfillmentMethod,
      deliveryLocation: msg.deliveryLocation,
      status: initialStatus,
      cakeWeightKg: 0,
      itemSubtotal: 0,
      discountAmount: 0,
      discountedItemTotal: 0,
      deliveryCharge: 0,
      totalBill: 0,
      amountPaid: msg.paymentAmount,
      paymentMethod: msg.paymentMethod,
      pendingAmount: 0,
      paymentStatus: 'Unpaid',
      needsTimeConfirmation: false,
      noticeStatus: 'N/A',
      earliestValidIso: null,
      earliestValidTimeLabel: null,
      earliestValidDateTimeLabel: null,
      duplicateFlagged: false,
      duplicateMessageIds: [],
      capacityOverflowFlag: false,
      suggestedRescheduleDates: [],
      flags: [...msg.flags],
      warnings: [],
      rawMessages: [msg.rawLine],
    };

    if (msg.intent === 'new_order' && newOrder.items.length > 0) {
      const sig = orderSignature(newOrder);
      const dupMatch = orders.find(
        (o) =>
          o.status !== STATUS_CANCELLED &&
          o.status !== STATUS_REJECTED_NOTICE &&
          o.status !== STATUS_UNCERTAIN &&
          o.status !== STATUS_INQUIRY &&
          orderSignature(o) === sig
      );
      if (dupMatch) {
        msg.intent = 'duplicate';
        msg.flags = [`Duplicate of ${dupMatch.orderId} — not counted twice`];
        msg.notes = `Semantic duplicate of ${dupMatch.orderId}; flagged for confirmation`;
        dupMatch.duplicateFlagged = true;
        dupMatch.duplicateMessageIds.push(msg.messageId);
        dupMatch.sourceMessageIds.push(msg.messageId);
        dupMatch.rawMessages.push(msg.rawLine);
        dupMatch.updatedAt = msg.timestamp;
        dupMatch.flags.push(`Duplicate Msg #${msg.messageId} ignored`);
        evaluateOrderStatusAndNotice(
          dupMatch,
          noticeRefByOrder.get(dupMatch.orderId),
          unrecognizedByOrder.get(dupMatch.orderId)
        );
        recalculateOrderBill(dupMatch);
        seq -= 1;
        continue;
      }
    }

    noticeRefByOrder.set(orderId, msg.timestampMs);
    unrecognizedByOrder.set(orderId, msg.hasUnrecognizedItems);
    evaluateOrderStatusAndNotice(newOrder, msg.timestampMs, msg.hasUnrecognizedItems);
    recalculateOrderBill(newOrder);
    orders.push(newOrder);

    if (msg.intent === 'new_order' && newOrder.status !== STATUS_REJECTED_NOTICE) {
      seenBodiesByCustomer.set(custKey, { msgId: msg.messageId, normBody, order: newOrder });
    }
  }

  // Finalize display helpers before capacity check
  orders.forEach(finalizeOrderDisplayFields);

  // Build baking plans & apply 4 kg/day capacity overflow flagging (e.g., Neha on Thu 17 Dec)
  const bakingPlans = buildBakingPlansAndFlagCapacity(orders);

  // Re-finalize bills & display fields after capacity flagging
  orders.forEach((o) => {
    recalculateOrderBill(o);
    finalizeOrderDisplayFields(o);
  });

  const activeOrders = orders.filter((o) => ACTIVE_ORDER_STATUSES.has(o.status));
  const uncertainOrInactiveOrders = orders.filter((o) => !ACTIVE_ORDER_STATUSES.has(o.status));

  const replies = generateCustomerReplies(parsedMessages, orders, answeredKeys);

  const totalActiveOrderValue =
    Math.round(activeOrders.reduce((acc, o) => acc + o.totalBill, 0) * 100) / 100;
  const totalAmountPaid =
    Math.round(activeOrders.reduce((acc, o) => acc + o.amountPaid, 0) * 100) / 100;
  const totalAmountPending =
    Math.round(activeOrders.reduce((acc, o) => acc + o.pendingAmount, 0) * 100) / 100;
  const totalDiscount =
    Math.round(activeOrders.reduce((acc, o) => acc + o.discountAmount, 0) * 100) / 100;
  const totalCakeKg =
    Math.round(activeOrders.reduce((acc, o) => acc + o.cakeWeightKg, 0) * 100) / 100;

  const thuPlan = bakingPlans.find((p) => p.bakingDate === '2026-12-17');

  const metrics = {
    totalMessages: parsedMessages.length,
    activeOrdersCount: activeOrders.length,
    confirmedOrdersCount: activeOrders.filter((o) => o.status !== STATUS_PENDING_CAPACITY).length,
    pendingCapacityCount: activeOrders.filter((o) => o.status === STATUS_PENDING_CAPACITY).length,
    uncertainOrInactiveCount: uncertainOrInactiveOrders.length,
    timeConfirmationsNeeded: activeOrders.filter((o) => o.needsTimeConfirmation).length,
    activeOrderValue: totalActiveOrderValue,
    amountPaid: totalAmountPaid,
    amountPending: totalAmountPending,
    totalDiscount,
    totalCakeKg,
    thursdayCakeDemandKg: thuPlan ? thuPlan.totalCakeKg : 0,
    thursdayCapacityKg: thuPlan ? thuPlan.maxCapacityKg : 4,
    thursdayOverflowKg: thuPlan ? thuPlan.overflowKg : 0,
    capacityWarningsCount: bakingPlans.filter((p) => p.isOverCapacity).length,
    unansweredReplies: replies.filter((r) => !r.isAnswered).length,
    totalReplies: replies.length,
  };

  const charts = {
    dailyCapacity: bakingPlans.map((p) => ({
      date: p.shortLabel,
      withinCapacityKg: p.withinCapacityKg,
      overflowKg: p.overflowKg,
      totalCakeKg: p.totalCakeKg,
      capacityLimitKg: p.maxCapacityKg,
      brownies: p.browniesCount,
      cupcakes: p.cupcakesCount,
      cookieJars: p.cookieJarsCount,
    })),
    customerBilling: activeOrders.map((o) => ({
      customer: o.customer,
      totalBill: o.totalBill,
      amountPaid: o.amountPaid,
      pendingAmount: o.pendingAmount,
      status: o.status,
    })),
    orderStatusBreakdown: [
      {
        name: 'Confirmed (Time Needed)',
        value: activeOrders.filter((o) => o.status !== STATUS_PENDING_CAPACITY).length,
        color: '#2563EB',
      },
      {
        name: 'Pending Capacity',
        value: activeOrders.filter((o) => o.status === STATUS_PENDING_CAPACITY).length,
        color: '#DC2626',
      },
      {
        name: 'Uncertain / Inquiry',
        value: uncertainOrInactiveOrders.filter(
          (o) => o.status === STATUS_UNCERTAIN || o.status === STATUS_INQUIRY
        ).length,
        color: '#D97706',
      },
      {
        name: 'Cancelled / Rejected',
        value: uncertainOrInactiveOrders.filter(
          (o) => o.status === STATUS_CANCELLED || o.status === STATUS_REJECTED_NOTICE
        ).length,
        color: '#64748B',
      },
    ].filter((s) => s.value > 0),
    paymentSplit: [
      { name: 'Paid', value: totalAmountPaid, color: '#16A34A' },
      { name: 'Pending', value: totalAmountPending, color: '#D97706' },
    ],
  };

  return {
    generatedAt: new Date().toISOString(),
    messages: parsedMessages,
    orders,
    activeOrders,
    uncertainOrInactiveOrders,
    bakingPlans,
    replies,
    metrics,
    charts,
    assumptions: DOCUMENTED_ASSUMPTIONS,
  };
}
