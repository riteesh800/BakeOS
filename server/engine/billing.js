import {
  ACTIVE_ORDER_STATUSES,
  CAKE_PRICES_PER_KG,
  CUPCAKE_PACK_PRICE,
  CUPCAKE_PACK_SIZE,
  CUPCAKE_SINGLE_PRICE,
  DELIVERY_FEE,
  EGGLESS_SURCHARGE_PER_KG,
  FREE_DELIVERY_THRESHOLD,
  REPEAT_DISCOUNT_RATE,
  UNIT_PRICES,
} from './config.js';

export function formatItemLabel(item) {
  if (item.category === 'cake') {
    const suffix = item.eggless ? ' (Eggless)' : '';
    return `${item.quantity} kg ${item.product}${suffix}`;
  }
  const qtyInt = Number.isInteger(item.quantity) ? item.quantity : Number(item.quantity.toFixed(2));
  const unitWord = qtyInt !== 1 && !item.product.endsWith('s') ? `${item.product}s` : item.product;
  return `${qtyInt} ${unitWord}`;
}

export function formatItemsSummary(items) {
  if (!items || items.length === 0) return '—';
  return items.map(formatItemLabel).join(', ');
}

export function priceOrderItem(item) {
  if (item.category === 'cake') {
    const rate = CAKE_PRICES_PER_KG[item.product] || 0;
    const base = Math.round(rate * item.quantity * 100) / 100;
    const surcharge = item.eggless ? Math.round(EGGLESS_SURCHARGE_PER_KG * item.quantity * 100) / 100 : 0;
    item.baseAmount = base;
    item.surchargeAmount = surcharge;
    item.lineTotal = Math.round((base + surcharge) * 100) / 100;
    return item;
  }

  if (item.product === 'Cupcake') {
    const qtyInt = Math.round(item.quantity);
    const packs = Math.floor(qtyInt / CUPCAKE_PACK_SIZE);
    const singles = qtyInt % CUPCAKE_PACK_SIZE;
    const total = Math.round((packs * CUPCAKE_PACK_PRICE + singles * CUPCAKE_SINGLE_PRICE) * 100) / 100;
    item.baseAmount = total;
    item.surchargeAmount = 0;
    item.lineTotal = total;
    return item;
  }

  const unitRate = UNIT_PRICES[item.product] || 0;
  const total = Math.round(unitRate * item.quantity * 100) / 100;
  item.baseAmount = total;
  item.surchargeAmount = 0;
  item.lineTotal = total;
  return item;
}

export function recalculateOrderBill(order) {
  let cakeKg = 0;
  let subtotal = 0;

  for (const item of order.items) {
    priceOrderItem(item);
    subtotal += item.lineTotal;
    if (item.category === 'cake') {
      cakeKg += item.quantity;
    }
  }

  order.cakeWeightKg = Math.round(cakeKg * 100) / 100;

  if (!ACTIVE_ORDER_STATUSES.has(order.status) || order.items.length === 0) {
    order.itemSubtotal = 0;
    order.discountAmount = 0;
    order.discountedItemTotal = 0;
    order.deliveryCharge = 0;
    order.totalBill = 0;
    order.pendingAmount = 0;
    order.paymentStatus = order.status === 'Cancelled' ? 'Cancelled' : 'Not Billable';
    return order;
  }

  order.itemSubtotal = Math.round(subtotal * 100) / 100;
  order.discountAmount = order.isRepeatCustomer
    ? Math.round(order.itemSubtotal * REPEAT_DISCOUNT_RATE * 100) / 100
    : 0;
  order.discountedItemTotal = Math.round((order.itemSubtotal - order.discountAmount) * 100) / 100;

  if (order.fulfillmentMethod === 'Delivery') {
    order.deliveryCharge = order.discountedItemTotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  } else {
    order.deliveryCharge = 0;
  }

  order.totalBill = Math.round((order.discountedItemTotal + order.deliveryCharge) * 100) / 100;
  order.pendingAmount = Math.round(Math.max(order.totalBill - order.amountPaid, 0) * 100) / 100;

  if (order.totalBill > 0 && order.pendingAmount === 0) {
    order.paymentStatus = 'FULLY PAID';
  } else if (order.amountPaid > 0) {
    order.paymentStatus = 'Partial Advance';
  } else {
    order.paymentStatus = 'Unpaid';
  }

  return order;
}
