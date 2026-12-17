import {
  ACTIVE_ORDER_STATUSES,
  STATUS_CANCELLED,
  STATUS_CONFIRMED,
  STATUS_INQUIRY,
  STATUS_PENDING_CAPACITY,
  STATUS_REJECTED_NOTICE,
  STATUS_UNCERTAIN,
} from './config.js';
import { formatClockTime12h, formatDisplayDate } from './parser.js';

function fmtInr(amount) {
  const num = Number(amount || 0);
  if (Number.isInteger(num)) {
    return `₹${num.toLocaleString('en-IN')}`;
  }
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function buildReplyForOrder(order, latestMsg) {
  const name = order.customer;

  if (order.status === STATUS_CANCELLED) {
    const itemsDesc = order.items && order.items.length > 0 ? ` (${order.itemsSummary})` : '';
    const dateDesc = order.deliveryDate ? ` for ${formatDisplayDate(order.deliveryDate, false)}` : '';
    return {
      reasonSummary: 'Order cancelled',
      replyText: `Hi ${name}, your order${itemsDesc}${dateDesc} has been cancelled as requested. No problem at all—please feel free to message anytime for future orders!`,
    };
  }

  if (order.status === STATUS_REJECTED_NOTICE) {
    return {
      reasonSummary: 'Same-day (<24h) order declined',
      replyText: `Hi ${name}, thanks for reaching out! Unfortunately we require at least 24 hours' advance notice for cake orders, so we can't fulfill a same-day request for today. If you'd like to order for tomorrow afternoon/evening or a later date (Chocolate Truffle ₹800/kg or Red Velvet ₹950/kg), I'd be happy to help!`,
    };
  }

  if (order.status === STATUS_INQUIRY) {
    return {
      reasonSummary: 'Gluten-free / dietary availability check',
      replyText: `Hi ${name}, thanks for messaging! Let me check ingredient availability before confirming gluten-free options—I don't want to assume without verifying. Could you share which item, quantity, and date you're looking for so I can confirm?`,
    };
  }

  if (order.status === STATUS_UNCERTAIN) {
    const lower = latestMsg.body.toLowerCase();
    if (lower.includes('last time') || lower.includes('usual')) {
      const discountNote = order.isRepeatCustomer
        ? ' (with your 10% repeat-customer discount applied once confirmed)'
        : '';
      return {
        reasonSummary: 'Previous order unknown — clarify details',
        replyText: `Hi ${name}, lovely to hear from you! I don't have your previous order details pulled up here—could you please confirm the item(s), weight/quantity, preferred date & time (24h advance notice), and whether it's pickup or delivery${discountNote}?`,
      };
    }

    const missing = [];
    if (!order.items || order.items.length === 0) missing.push('items & quantities');
    if (!order.deliveryDate) missing.push('preferred date & time');
    if (!order.fulfillmentMethod) missing.push('pickup or delivery address');
    const askStr = missing.length > 0 ? missing.join(', ') : 'the full order details';
    return {
      reasonSummary: 'Clarification needed before confirming',
      replyText: `Hi ${name}, thanks for your message! Before I confirm your order, could you please clarify ${askStr}? (Cakes are baked in 0.5 kg increments with 24h advance notice.)`,
    };
  }

  const dateStr = order.deliveryDate ? formatDisplayDate(order.deliveryDate, false) : 'the requested date';
  const methodStr =
    order.fulfillmentMethod === 'Delivery'
      ? `delivery${order.deliveryLocation ? ` to ${order.deliveryLocation}` : ''}`
      : 'pickup';

  if (order.status === STATUS_PENDING_CAPACITY) {
    const altList =
      order.suggestedRescheduleDates && order.suggestedRescheduleDates.length > 0
        ? order.suggestedRescheduleDates.map((d) => d.replace(/\s*\([^)]+\)/, '')).join(' or ')
        : 'Friday or Saturday';
    const timeNote = order.earliestValidTimeLabel
      ? ` (Please also share your preferred delivery time—note our 24h notice rule requires ${order.earliestValidTimeLabel} or later if a Thursday slot opens.)`
      : '';
    return {
      reasonSummary: 'Capacity full on Thursday — request reschedule',
      replyText: `Hi ${name}, thanks for reaching out for ${order.itemsSummary} (${methodStr}, Total: ${fmtInr(
        order.totalBill
      )} incl. ${fmtInr(order.deliveryCharge)} delivery). However, our ${dateStr} 4 kg baking capacity is already full! Would ${altList} work for you instead?${timeNote}`,
    };
  }

  // Confirmed or Confirmed (Time Needed)
  const isFullyPaid = order.totalBill > 0 && order.pendingAmount === 0;
  const billParts = [];

  if (isFullyPaid) {
    billParts.push(`we received your full payment of ${fmtInr(order.totalBill)} (₹0 balance due)`);
  } else {
    billParts.push(`Total: ${fmtInr(order.totalBill)}`);
    if (order.discountAmount > 0) {
      billParts.push(`incl. 10% repeat discount (-${fmtInr(order.discountAmount)})`);
    }
    if (order.fulfillmentMethod === 'Delivery') {
      billParts.push(order.deliveryCharge === 0 ? 'free delivery' : `incl. ${fmtInr(order.deliveryCharge)} delivery`);
    }
    if (order.amountPaid > 0) {
      const payMode = order.paymentMethod && order.paymentMethod !== 'Full Settlement' ? ` via ${order.paymentMethod}` : '';
      billParts.push(`received ${fmtInr(order.amountPaid)}${payMode}, balance ${fmtInr(order.pendingAmount)}`);
    }
  }
  const billSummary = billParts.join(', ');

  const prompts = [];
  if (order.duplicateFlagged) {
    prompts.push('confirm this is for 1 order only (we received two identical messages)');
  }
  if (order.earliestValidTimeLabel) {
    prompts.push(
      `confirm your preferred ${(order.fulfillmentMethod || 'fulfillment').toLowerCase()} time at or after ${
        order.earliestValidTimeLabel
      } on ${dateStr} (24h notice rule)`
    );
  } else if (order.needsTimeConfirmation) {
    prompts.push(
      `share your preferred ${(order.fulfillmentMethod || 'pickup/delivery').toLowerCase()} time`
    );
  } else if (order.fulfillmentMethod === 'Delivery' && !order.deliveryLocation) {
    prompts.push('share your delivery address');
  }

  if (order.status === STATUS_CONFIRMED && prompts.length === 0) {
    const timeStr = order.deliveryTime ? ` at ${formatClockTime12h(order.deliveryTime)}` : '';
    return {
      reasonSummary: isFullyPaid ? 'Full payment acknowledged + confirmed' : 'Order fully confirmed',
      replyText: `Hi ${name}, your order for ${order.itemsSummary} on ${dateStr}${timeStr} (${methodStr}) is confirmed! ${
        isFullyPaid ? 'Thank you—' + billSummary : billSummary
      }.`,
    };
  }

  const reasonParts = [];
  if (isFullyPaid) reasonParts.push('Confirm full payment (no payment ask)');
  else if (order.amountPaid > 0) reasonParts.push('Acknowledge advance payment');
  if (order.duplicateFlagged) reasonParts.push('Confirm duplicate message');
  if (order.earliestValidTimeLabel) reasonParts.push('Confirm time >= 24h window');
  else if (order.needsTimeConfirmation) reasonParts.push('Confirm exact time');
  if (reasonParts.length === 0) reasonParts.push('Order confirmation');

  const promptSentence = ` Please ${prompts.join(' and ')}.`;
  const intro = isFullyPaid
    ? `Hi ${name}, thank you—${billSummary}! Noted your updated order for ${order.itemsSummary} on ${dateStr} (${methodStr}).`
    : `Hi ${name}, noted your order for ${order.itemsSummary} on ${dateStr} (${methodStr}). ${billSummary}.`;

  return {
    reasonSummary: reasonParts.join(' + '),
    replyText: `${intro}${promptSentence}`,
  };
}

export function generateCustomerReplies(messages, orders, answeredKeys = new Set()) {
  const latestMsgByCustomer = new Map();
  for (const msg of messages) {
    latestMsgByCustomer.set(msg.sender.toLowerCase(), msg);
  }

  const ordersByCustomer = new Map();
  for (const order of orders) {
    const key = order.customer.toLowerCase();
    if (!ordersByCustomer.has(key)) ordersByCustomer.set(key, []);
    ordersByCustomer.get(key).push(order);
  }

  const orderedCustomers = [...latestMsgByCustomer.keys()].sort((a, b) => {
    const ma = latestMsgByCustomer.get(a);
    const mb = latestMsgByCustomer.get(b);
    if (ma.timestampMs !== mb.timestampMs) return ma.timestampMs - mb.timestampMs;
    return ma.messageId - mb.messageId;
  });

  const replies = [];
  for (const custKey of orderedCustomers) {
    const latestMsg = latestMsgByCustomer.get(custKey);
    const custOrders = ordersByCustomer.get(custKey) || [];
    let targetOrder;
    if (custOrders.length > 0) {
      const active = custOrders.filter((o) => ACTIVE_ORDER_STATUSES.has(o.status));
      targetOrder = active.length > 0 ? active[active.length - 1] : custOrders[custOrders.length - 1];
    } else {
      targetOrder = {
        orderId: 'MSG',
        customer: latestMsg.sender,
        isRepeatCustomer: false,
        status: latestMsg.intent === 'inquiry' ? STATUS_INQUIRY : STATUS_UNCERTAIN,
        items: [],
        itemsSummary: '—',
      };
    }

    const { reasonSummary, replyText } = buildReplyForOrder(targetOrder, latestMsg);
    const messageKey = `${custKey}::${latestMsg.messageId}::${latestMsg.timestamp}`;

    replies.push({
      customer: latestMsg.sender,
      latestMessageId: latestMsg.messageId,
      latestTimestamp: latestMsg.timestamp,
      latestTimeDisplay: `${formatDisplayDate(latestMsg.msgDate, false)} ${latestMsg.msgTime}`,
      statusCategory: targetOrder.status,
      paymentStatus: targetOrder.paymentStatus || '—',
      reasonSummary,
      replyText,
      messageKey,
      isAnswered: answeredKeys.has(messageKey),
    });
  }

  return replies;
}
