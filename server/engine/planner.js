import {
  ACTIVE_ORDER_STATUSES,
  ADVANCE_NOTICE_HOURS,
  MAX_DAILY_CAKE_CAPACITY_KG,
  STATUS_CANCELLED,
  STATUS_CONFIRMED,
  STATUS_CONFIRMED_TIME_NEEDED,
  STATUS_INQUIRY,
  STATUS_PENDING_CAPACITY,
  STATUS_REJECTED_NOTICE,
  STATUS_UNCERTAIN,
  TIME_WINDOW_BOUNDARIES,
} from './config.js';
import { addDaysYmd, formatDisplayDate, toUtcEpochMs } from './parser.js';

export function isValidCakeIncrement(weightKg) {
  return weightKg > 0 && Math.abs(weightKg * 2 - Math.round(weightKg * 2)) <= 1e-6;
}

function formatEpochShort(ms) {
  const dt = new Date(ms);
  const hour24 = dt.getUTCHours();
  const min = String(dt.getUTCMinutes()).padStart(2, '0');
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const day = dt.getUTCDate();
  const month = dt.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
  const year = dt.getUTCFullYear();
  return {
    timeLabel: `${hour12}:${min} ${suffix}`,
    shortDateTime: `${hour12}:${min} ${suffix} on ${day} ${month}`,
    fullDateTime: `${hour12}:${min} ${suffix} on ${day} ${month} ${year}`,
    iso: dt.toISOString(),
  };
}

export function evaluateOrderStatusAndNotice(order, noticeReferenceMs, hasUnrecognizedItems = false) {
  order.flags = order.flags.filter(
    (f) =>
      !f.startsWith('24h notice') &&
      !f.startsWith('Time confirmation') &&
      !f.startsWith('Same-day') &&
      !f.startsWith('Capacity overflow')
  );
  order.warnings = [];
  order.earliestValidIso = null;
  order.earliestValidTimeLabel = null;
  order.earliestValidDateTimeLabel = null;
  order.needsTimeConfirmation = false;
  order.capacityOverflowFlag = false;
  order.suggestedRescheduleDates = [];

  if (order.status === STATUS_CANCELLED) {
    order.noticeStatus = 'N/A (Cancelled)';
    return order;
  }

  if (order.status === STATUS_INQUIRY) {
    order.noticeStatus = 'N/A (Inquiry)';
    return order;
  }

  if (order.deliveryDate !== null) {
    if (order.deliveryTime !== null) {
      const [hh, mm] = order.deliveryTime.split(':').map(Number);
      const targetMs = toUtcEpochMs(order.deliveryDate, hh, mm);
      const hoursNotice = (targetMs - noticeReferenceMs) / 3600000;
      if (hoursNotice < ADVANCE_NOTICE_HOURS) {
        order.status = STATUS_REJECTED_NOTICE;
        order.noticeStatus = `Rejected (${hoursNotice.toFixed(1)}h < 24h)`;
        const refFmt = formatEpochShort(noticeReferenceMs);
        const tgtFmt = formatEpochShort(targetMs);
        const msg = `Same-day / <24h notice (${hoursNotice.toFixed(1)} hours between ${refFmt.shortDateTime} and ${tgtFmt.shortDateTime}).`;
        order.flags.push(msg);
        order.warnings.push(msg);
        return order;
      }
      order.noticeStatus = `Pass (${hoursNotice.toFixed(1)}h)`;
      order.needsTimeConfirmation = false;
    } else {
      order.needsTimeConfirmation = true;
      const maxMs = toUtcEpochMs(order.deliveryDate, 23, 59);
      const maxHours = (maxMs - noticeReferenceMs) / 3600000;
      if (maxHours < ADVANCE_NOTICE_HOURS) {
        order.status = STATUS_REJECTED_NOTICE;
        order.noticeStatus = 'Rejected (Same-day / <24h)';
        const msg = 'Same-day request violates 24-hour advance notice requirement.';
        order.flags.push(msg);
        order.warnings.push(msg);
        return order;
      }

      let minCheckMs;
      if (order.timeWindow && TIME_WINDOW_BOUNDARIES[order.timeWindow]) {
        const [wh, wm] = TIME_WINDOW_BOUNDARIES[order.timeWindow];
        minCheckMs = toUtcEpochMs(order.deliveryDate, wh, wm);
      } else {
        minCheckMs = toUtcEpochMs(order.deliveryDate, 0, 0);
      }

      const minHours = (minCheckMs - noticeReferenceMs) / 3600000;
      if (minHours >= ADVANCE_NOTICE_HOURS) {
        order.noticeStatus = 'Pass (>= 24h)';
        order.flags.push('Time confirmation required (no exact clock time specified)');
      } else {
        const earliestMs = noticeReferenceMs + ADVANCE_NOTICE_HOURS * 3600000;
        const fmt = formatEpochShort(earliestMs);
        order.earliestValidIso = fmt.iso;
        order.earliestValidTimeLabel = fmt.timeLabel;
        order.earliestValidDateTimeLabel = fmt.shortDateTime;
        order.noticeStatus = `Conditional (>= ${fmt.shortDateTime})`;
        order.warnings.push(
          `24h notice conditional: ${order.fulfillmentMethod || 'Fulfillment'} slot must be at or after ${fmt.fullDateTime}.`
        );
        order.flags.push('Time confirmation required + 24h earliest-slot check');
      }
    }
  } else {
    order.noticeStatus = 'Date Missing';
  }

  let missingOrInvalid = false;

  if (!order.items || order.items.length === 0 || hasUnrecognizedItems) {
    missingOrInvalid = true;
  }

  for (const item of order.items) {
    if (item.category === 'cake' && !isValidCakeIncrement(item.quantity)) {
      missingOrInvalid = true;
      const warn = `Invalid cake weight ${item.quantity} kg for ${item.product}: must be in 0.5 kg increments.`;
      if (!order.warnings.includes(warn)) order.warnings.push(warn);
    }
  }

  if (order.deliveryDate === null) {
    missingOrInvalid = true;
    order.warnings.push('Delivery/pickup date is missing — ask customer.');
  }

  if (order.fulfillmentMethod === null) {
    missingOrInvalid = true;
    order.warnings.push('Delivery vs. pickup method is missing — ask customer.');
  } else if (order.fulfillmentMethod === 'Delivery' && !order.deliveryLocation) {
    order.warnings.push('Delivery area/address not specified — confirm location.');
  }

  if (order.duplicateFlagged) {
    order.warnings.push('Duplicate WhatsApp message detected — verify single order before baking.');
  }

  if (missingOrInvalid) {
    order.status = STATUS_UNCERTAIN;
  } else if (order.needsTimeConfirmation) {
    order.status = STATUS_CONFIRMED_TIME_NEEDED;
  } else {
    order.status = STATUS_CONFIRMED;
  }

  return order;
}

export function buildBakingPlansAndFlagCapacity(orders) {
  const byDate = new Map();
  for (const order of orders) {
    if (ACTIVE_ORDER_STATUSES.has(order.status) && order.deliveryDate) {
      if (!byDate.has(order.deliveryDate)) byDate.set(order.deliveryDate, []);
      byDate.get(order.deliveryDate).push(order);
    }
  }

  // First pass: calculate baseline cake weight per date to offer accurate reschedule suggestions
  const cakeKgByDate = new Map();
  for (const [d, dayOrders] of byDate.entries()) {
    const sumKg = dayOrders.reduce((acc, o) => acc + o.cakeWeightKg, 0);
    cakeKgByDate.set(d, Math.round(sumKg * 100) / 100);
  }

  const plans = [];
  const sortedDates = [...byDate.keys()].sort();

  for (const bakingDate of sortedDates) {
    const dayOrders = [...byDate.get(bakingDate)].sort((a, b) => a.createdAtMs - b.createdAtMs);
    let runningCakeKg = 0;
    let totalCakeKg = 0;
    let brownies = 0;
    let cupcakes = 0;
    let cookieJars = 0;
    let timeNeeded = 0;
    const warnings = [];
    const overflowOrders = [];

    // Find next 2 dates after bakingDate with available capacity for suggestions
    const findAlternatives = (neededKg) => {
      const alts = [];
      for (let offset = 1; offset <= 7 && alts.length < 2; offset += 1) {
        const candDate = addDaysYmd(bakingDate, offset);
        const used = cakeKgByDate.get(candDate) || 0;
        const free = Math.round((MAX_DAILY_CAKE_CAPACITY_KG - used) * 100) / 100;
        if (free >= neededKg) {
          alts.push(`${formatDisplayDate(candDate)} (${free} kg free)`);
        }
      }
      return alts;
    };

    for (const order of dayOrders) {
      for (const item of order.items) {
        if (item.category === 'cake') totalCakeKg += item.quantity;
        else if (item.product === 'Brownie') brownies += Math.round(item.quantity);
        else if (item.product === 'Cupcake') cupcakes += Math.round(item.quantity);
        else if (item.product === 'Cookie Jar') cookieJars += Math.round(item.quantity);
      }

      if (order.cakeWeightKg > 0) {
        const nextTotal = Math.round((runningCakeKg + order.cakeWeightKg) * 100) / 100;
        if (nextTotal > MAX_DAILY_CAKE_CAPACITY_KG) {
          const overflowBy = Math.round((nextTotal - MAX_DAILY_CAKE_CAPACITY_KG) * 100) / 100;
          order.status = STATUS_PENDING_CAPACITY;
          order.capacityOverflowFlag = true;
          const alts = findAlternatives(order.cakeWeightKg);
          order.suggestedRescheduleDates = alts;
          const altText = alts.length > 0 ? ` Suggest rescheduling to ${alts.join(' or ')}.` : '';
          const capWarn = `Capacity overflow (+${overflowBy} kg): ${formatDisplayDate(
            bakingDate
          )} exceeds ${MAX_DAILY_CAKE_CAPACITY_KG} kg limit (${nextTotal} / ${MAX_DAILY_CAKE_CAPACITY_KG} kg).${altText}`;
          if (!order.warnings.includes(capWarn)) order.warnings.unshift(capWarn);
          if (!order.flags.some((f) => f.startsWith('Capacity overflow'))) {
            order.flags.push(`Capacity overflow (+${overflowBy} kg) — confirm reschedule`);
          }
          overflowOrders.push(`${order.customer} (${order.cakeWeightKg} kg)`);
        }
        runningCakeKg = nextTotal;
      }

      if (order.needsTimeConfirmation) timeNeeded += 1;
      if (order.earliestValidDateTimeLabel) {
        warnings.push(`${order.customer}: Confirm slot ≥ ${order.earliestValidTimeLabel} (24h notice rule).`);
      } else if (order.needsTimeConfirmation) {
        warnings.push(`${order.customer}: Time confirmation needed.`);
      }
      if (order.duplicateFlagged) {
        warnings.push(`${order.customer}: Duplicate message flagged — confirm 1x order only.`);
      }
    }

    totalCakeKg = Math.round(totalCakeKg * 100) / 100;
    const overflowKg = Math.round(Math.max(totalCakeKg - MAX_DAILY_CAKE_CAPACITY_KG, 0) * 100) / 100;
    const withinCapacityKg = Math.round(Math.min(totalCakeKg, MAX_DAILY_CAKE_CAPACITY_KG) * 100) / 100;
    const remainingCapacityKg = Math.round(Math.max(MAX_DAILY_CAKE_CAPACITY_KG - totalCakeKg, 0) * 100) / 100;
    const utilizationPct = Math.round((totalCakeKg / MAX_DAILY_CAKE_CAPACITY_KG) * 1000) / 10;
    const isOverCapacity = totalCakeKg > MAX_DAILY_CAKE_CAPACITY_KG;

    const suggestedAlternatives = isOverCapacity ? findAlternatives(overflowKg) : [];

    if (isOverCapacity) {
      const altText =
        suggestedAlternatives.length > 0
          ? ` Suggest rescheduling excess order to ${suggestedAlternatives.join(' or ')}.`
          : '';
      warnings.unshift(
        `OVER CAPACITY (+${overflowKg} kg overflow): ${totalCakeKg} kg demand vs ${MAX_DAILY_CAKE_CAPACITY_KG} kg limit. Flagged: ${overflowOrders.join(
          ', '
        )}.${altText}`
      );
    } else if (utilizationPct >= 80) {
      warnings.unshift(
        `High cake load: ${totalCakeKg} / ${MAX_DAILY_CAKE_CAPACITY_KG} kg (${utilizationPct}% used, ${remainingCapacityKg} kg remaining).`
      );
    }

    plans.push({
      bakingDate,
      dayLabel: formatDisplayDate(bakingDate, true),
      shortLabel: formatDisplayDate(bakingDate, false),
      orders: dayOrders.map((o) => ({
        orderId: o.orderId,
        customer: o.customer,
        itemsSummary: o.itemsSummary,
        cakeWeightKg: o.cakeWeightKg,
        fulfillmentSummary: o.fulfillmentSummary,
        deliveryTime: o.deliveryTime,
        status: o.status,
        noticeStatus: o.noticeStatus,
        capacityOverflowFlag: o.capacityOverflowFlag,
        needsTimeConfirmation: o.needsTimeConfirmation,
      })),
      totalCakeKg,
      maxCapacityKg: MAX_DAILY_CAKE_CAPACITY_KG,
      withinCapacityKg,
      overflowKg,
      remainingCapacityKg,
      utilizationPct,
      isOverCapacity,
      browniesCount: brownies,
      cupcakesCount: cupcakes,
      cookieJarsCount: cookieJars,
      timeConfirmationsNeeded: timeNeeded,
      suggestedAlternativeDates: suggestedAlternatives,
      warnings,
    });
  }

  return plans;
}
