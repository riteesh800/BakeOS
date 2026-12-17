import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  STATUS_CANCELLED,
  STATUS_CONFIRMED,
  STATUS_CONFIRMED_TIME_NEEDED,
  STATUS_INQUIRY,
  STATUS_PENDING_CAPACITY,
  STATUS_REJECTED_NOTICE,
  STATUS_UNCERTAIN,
} from '../server/engine/config.js';
import { processWhatsappTranscript } from '../server/engine/processor.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const INITIAL_TEXT = fs.readFileSync(
  path.resolve(__dirname, '..', 'data', 'initial_messages.txt'),
  'utf-8'
);

test('15 messages produce exact required revenue, paid, pending, and capacity metrics', () => {
  const state = processWhatsappTranscript(INITIAL_TEXT);

  assert.equal(state.metrics.totalMessages, 15);
  assert.equal(state.metrics.activeOrderValue, 7533);
  assert.equal(state.metrics.amountPaid, 2145);
  assert.equal(state.metrics.amountPending, 5388);
  assert.equal(state.metrics.thursdayCakeDemandKg, 5);
  assert.equal(state.metrics.thursdayCapacityKg, 4);
  assert.equal(state.metrics.thursdayOverflowKg, 1);
  assert.equal(state.metrics.capacityWarningsCount, 1);
  assert.equal(state.activeOrders.length, 5);
  assert.equal(state.uncertainOrInactiveOrders.length, 4);
});

test('Imran modified to 2kg ₹1900, Neha flagged capacity confirmation ₹880, Rohit FULLY PAID ₹1145', () => {
  const state = processWhatsappTranscript(INITIAL_TEXT);
  const byCustomer = Object.fromEntries(state.orders.map((o) => [o.customer, o]));

  // Imran: updated 1.5 -> 2 kg Red Velvet, ₹1,900, Pickup, 24h earliest >= 5:00 PM
  const imran = byCustomer.Imran;
  assert.equal(imran.status, STATUS_CONFIRMED_TIME_NEEDED);
  assert.equal(imran.cakeWeightKg, 2);
  assert.equal(imran.totalBill, 1900);
  assert.equal(imran.amountPaid, 0);
  assert.equal(imran.pendingAmount, 1900);
  assert.equal(imran.earliestValidTimeLabel, '5:00 PM');

  // Neha: 1 kg Chocolate Truffle, Thu 17 Dec, Delivery JP Nagar, ₹800 + ₹80 = ₹880, Pending Capacity Confirmation
  const neha = byCustomer.Neha;
  assert.equal(neha.status, STATUS_PENDING_CAPACITY);
  assert.equal(neha.capacityOverflowFlag, true);
  assert.equal(neha.deliveryDate, '2026-12-17');
  assert.equal(neha.fulfillmentMethod, 'Delivery');
  assert.equal(neha.deliveryLocation, 'JP Nagar');
  assert.equal(neha.totalBill, 880);
  assert.equal(neha.pendingAmount, 880);
  assert.equal(neha.earliestValidTimeLabel, '5:20 PM');
  assert.ok(neha.suggestedRescheduleDates.length >= 1);

  // Rohit: 0.5 kg Red Velvet Eggless + 12 cupcakes + ₹80 delivery = ₹1,145 FULLY PAID
  const rohit = byCustomer.Rohit;
  assert.equal(rohit.status, STATUS_CONFIRMED_TIME_NEEDED);
  assert.equal(rohit.totalBill, 1145);
  assert.equal(rohit.amountPaid, 1145);
  assert.equal(rohit.pendingAmount, 0);
  assert.equal(rohit.paymentStatus, 'FULLY PAID');

  // Kavya: ₹2,088 total, ₹1,000 paid GPay, ₹1,088 pending
  const kavya = byCustomer.Kavya;
  assert.equal(kavya.totalBill, 2088);
  assert.equal(kavya.amountPaid, 1000);
  assert.equal(kavya.pendingAmount, 1088);

  // Divya: counted once, ₹1,520, duplicate flagged
  const divya = byCustomer.Divya;
  assert.equal(divya.totalBill, 1520);
  assert.equal(divya.duplicateFlagged, true);

  // Preserved inactive/uncertain statuses
  assert.equal(byCustomer.Anjali.status, STATUS_CANCELLED);
  assert.equal(byCustomer.Farhan.status, STATUS_UNCERTAIN);
  assert.equal(byCustomer.Sneha.status, STATUS_INQUIRY);
  assert.equal(byCustomer.Kiran.status, STATUS_REJECTED_NOTICE);
});

test('Baking schedule Thursday 5kg (4kg + 1kg overflow), Friday 0.5kg, Saturday 0kg', () => {
  const state = processWhatsappTranscript(INITIAL_TEXT);
  const plans = Object.fromEntries(state.bakingPlans.map((p) => [p.bakingDate, p]));

  const thu = plans['2026-12-17'];
  assert.equal(thu.totalCakeKg, 5);
  assert.equal(thu.withinCapacityKg, 4);
  assert.equal(thu.overflowKg, 1);
  assert.equal(thu.isOverCapacity, true);
  assert.equal(thu.browniesCount, 12);

  const fri = plans['2026-12-18'];
  assert.equal(fri.totalCakeKg, 0.5);
  assert.equal(fri.overflowKg, 0);
  assert.equal(fri.cupcakesCount, 12);

  const sat = plans['2026-12-19'];
  assert.equal(sat.totalCakeKg, 0);
  assert.equal(sat.cupcakesCount, 10);
  assert.equal(sat.cookieJarsCount, 3);
});

test('Customer replies address Neha capacity overflow and do not ask Rohit for payment', () => {
  const state = processWhatsappTranscript(INITIAL_TEXT);
  assert.equal(state.replies.length, 9);
  const replyMap = Object.fromEntries(state.replies.map((r) => [r.customer, r]));

  assert.match(replyMap.Neha.replyText, /full/i);
  assert.match(replyMap.Neha.replyText, /Fri|Sat|another/i);

  assert.match(replyMap.Imran.replyText, /2 kg Red Velvet/i);
  assert.match(replyMap.Imran.replyText, /5:00 PM/i);

  assert.match(replyMap.Rohit.replyText, /full payment/i);
  assert.doesNotMatch(replyMap.Rohit.replyText, /pending|balance due.*₹[1-9]|please pay/i);
});

test('Adding new message updates capacity, orders, and replies dynamically', () => {
  const extra = `${INITIAL_TEXT}\nDate: Thursday, 17 December 2026.\n08:00 Kavya: 2pm delivery works\n08:15 Farhan: 1 kg red velvet for Saturday 5pm, pickup`;
  const state = processWhatsappTranscript(extra);
  const byCustomer = Object.fromEntries(state.orders.map((o) => [o.customer, o]));

  assert.equal(byCustomer.Kavya.status, STATUS_CONFIRMED);
  assert.equal(byCustomer.Farhan.status, STATUS_CONFIRMED);
  // Farhan: 950 - 10% (95) = 855
  assert.equal(byCustomer.Farhan.totalBill, 855);
  assert.equal(state.metrics.activeOrderValue, 7533 + 855);
});
