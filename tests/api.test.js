import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { createApp } from '../server/index.js';
import { MESSAGES_JSON_FILE, ORDERS_JSON_FILE, resetToInitialMessages } from '../server/storage.js';

test('Express API serves 15-message state, persists new messages, toggles replies, and resets cleanly', async () => {
  resetToInitialMessages();

  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Verify initial 15-message state via HTTP GET /api/state
    const res1 = await fetch(`${baseUrl}/api/state`);
    assert.equal(res1.status, 200);
    const data1 = await res1.json();
    assert.equal(data1.metrics.totalMessages, 15);
    assert.equal(data1.metrics.activeOrderValue, 7533);
    assert.equal(data1.metrics.amountPaid, 2145);
    assert.equal(data1.metrics.amountPending, 5388);
    assert.equal(data1.metrics.thursdayCakeDemandKg, 5);
    assert.equal(data1.metrics.thursdayCapacityKg, 4);
    assert.equal(data1.metrics.thursdayOverflowKg, 1);

    // Verify local JSON files were persisted
    assert.ok(fs.existsSync(MESSAGES_JSON_FILE));
    assert.ok(fs.existsSync(ORDERS_JSON_FILE));

    // 2. Append a new message via POST /api/messages/append
    const res2 = await fetch(`${baseUrl}/api/messages/append`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        newText: '18:00 Neha: Friday 5pm works for me!',
        messageDate: '2026-12-16',
      }),
    });
    assert.equal(res2.status, 200);
    const data2 = await res2.json();
    assert.equal(data2.metrics.totalMessages, 16);
    const neha2 = data2.orders.find((o) => o.customer === 'Neha');
    assert.equal(neha2.deliveryDate, '2026-12-18');
    assert.equal(neha2.capacityOverflowFlag, false);
    assert.equal(data2.metrics.thursdayCakeDemandKg, 4);
    assert.equal(data2.metrics.thursdayOverflowKg, 0);

    // 3. Toggle reply answered via POST /api/replies/toggle
    const rohitKey = data2.replies.find((r) => r.customer === 'Rohit').messageKey;
    const res3 = await fetch(`${baseUrl}/api/replies/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messageKey: rohitKey }),
    });
    assert.equal(res3.status, 200);
    const data3 = await res3.json();
    assert.equal(data3.replies.find((r) => r.customer === 'Rohit').isAnswered, true);

    // 4. Verify Express serves built React frontend (client/dist)
    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const htmlText = await htmlRes.text();
    assert.match(htmlText, /Solopreneur OS/);

    // 5. Simulate server restart: stop server, start a fresh createApp() instance, confirm persisted JSON state survives!
    server.close();
    const appRestarted = createApp();
    const server2 = appRestarted.listen(0);
    const port2 = server2.address().port;
    try {
      const resRestart = await fetch(`http://127.0.0.1:${port2}/api/state`);
      assert.equal(resRestart.status, 200);
      const dataRestart = await resRestart.json();
      assert.equal(dataRestart.metrics.totalMessages, 16);
      assert.equal(dataRestart.replies.find((r) => r.customer === 'Rohit').isAnswered, true);

      // 6. Reset back to clean 15-message baseline
      const res4 = await fetch(`http://127.0.0.1:${port2}/api/messages/reset`, { method: 'POST' });
      assert.equal(res4.status, 200);
      const data4 = await res4.json();
      assert.equal(data4.metrics.totalMessages, 15);
      assert.equal(data4.metrics.activeOrderValue, 7533);
      assert.equal(data4.metrics.thursdayOverflowKg, 1);
    } finally {
      server2.close();
    }
  } finally {
    server.close();
    resetToInitialMessages();
  }
});
