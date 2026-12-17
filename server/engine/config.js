export const CAKE_PRICES_PER_KG = {
  'Chocolate Truffle': 800,
  'Red Velvet': 950,
};

export const EGGLESS_SURCHARGE_PER_KG = 100;

export const UNIT_PRICES = {
  Brownie: 60,
  'Cookie Jar': 350,
};

export const CUPCAKE_SINGLE_PRICE = 50;
export const CUPCAKE_PACK_SIZE = 6;
export const CUPCAKE_PACK_PRICE = 270;

export const DELIVERY_FEE = 80;
export const FREE_DELIVERY_THRESHOLD = 1500;

export const REPEAT_CUSTOMERS = {
  anjali: 'Anjali',
  farhan: 'Farhan',
  kavya: 'Kavya',
};
export const REPEAT_DISCOUNT_RATE = 0.1;

export const MAX_DAILY_CAKE_CAPACITY_KG = 4;
export const CAKE_WEIGHT_INCREMENT_KG = 0.5;
export const ADVANCE_NOTICE_HOURS = 24;

export const TIME_WINDOW_BOUNDARIES = {
  morning: [9, 0],
  noon: [12, 0],
  afternoon: [14, 0],
  evening: [17, 0],
  night: [20, 0],
};

export const STATUS_CONFIRMED = 'Confirmed';
export const STATUS_CONFIRMED_TIME_NEEDED = 'Confirmed (Time Needed)';
export const STATUS_PENDING_CAPACITY = 'Pending Capacity Confirmation';
export const STATUS_UNCERTAIN = 'Uncertain / Needs Clarification';
export const STATUS_INQUIRY = 'Inquiry / Availability Check';
export const STATUS_REJECTED_NOTICE = 'Rejected (24h Notice)';
export const STATUS_CANCELLED = 'Cancelled';

export const ACTIVE_ORDER_STATUSES = new Set([
  STATUS_CONFIRMED,
  STATUS_CONFIRMED_TIME_NEEDED,
  STATUS_PENDING_CAPACITY,
]);

export const DOCUMENTED_ASSUMPTIONS = [
  'Cupcake bundle pricing applies packs of 6 at ₹270 plus ₹50 per extra cupcake (e.g., 10 cupcakes = ₹470; 12 cupcakes = ₹540).',
  'Repeat customer 10% discount (Anjali, Farhan, Kavya) applies to item subtotals before evaluating the ₹1,500 free-delivery threshold.',
  'Daily 4 kg baking capacity tracks cake weights (Chocolate Truffle and Red Velvet in 0.5 kg increments); brownies, cupcakes, and cookie jars are tracked separately.',
  'Excess cake orders beyond 4 kg/day (Neha 1 kg on Thursday) are never silently dropped or auto-confirmed—they are flagged as Pending Capacity Confirmation with rescheduling options.',
  'Next-day orders without an exact clock time are checked against the 24-hour rule from their latest item/date confirmation timestamp and flagged for slot confirmation.',
  'Same-day or <24-hour requests (Kiran), cancellations (Anjali), unknown history references (Farhan), and dietary inquiries (Sneha) are kept separate from active bills and baking capacity.',
  'Identical duplicate messages (Divya #8 and #11) are counted once and flagged for confirmation.',
];
