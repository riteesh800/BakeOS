import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { processWhatsappTranscript } from './engine/processor.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const INITIAL_MESSAGES_FILE = path.join(DATA_DIR, 'initial_messages.txt');
export const MESSAGES_JSON_FILE = path.join(DATA_DIR, 'messages.json');
export const ORDERS_JSON_FILE = path.join(DATA_DIR, 'orders.json');
export const REPLIED_STATE_FILE = path.join(DATA_DIR, 'replied_state.json');

function ensureDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function formatDateHeader(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const weekday = dt.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  const day = dt.getUTCDate();
  const month = dt.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
  const year = dt.getUTCFullYear();
  return `Date: ${weekday}, ${day} ${month} ${year}.`;
}

export function loadRepliedKeys() {
  ensureDir();
  if (!fs.existsSync(REPLIED_STATE_FILE)) {
    fs.writeFileSync(REPLIED_STATE_FILE, JSON.stringify({ answeredKeys: [] }, null, 2), 'utf-8');
    return [];
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(REPLIED_STATE_FILE, 'utf-8'));
    return Array.isArray(parsed.answeredKeys) ? parsed.answeredKeys : [];
  } catch {
    return [];
  }
}

export function saveRepliedKeys(answeredKeys) {
  ensureDir();
  fs.writeFileSync(
    REPLIED_STATE_FILE,
    JSON.stringify({ answeredKeys: [...new Set(answeredKeys)].sort() }, null, 2),
    'utf-8'
  );
}

export function loadMessageStore() {
  ensureDir();
  if (!fs.existsSync(MESSAGES_JSON_FILE)) {
    const initialRaw = fs.existsSync(INITIAL_MESSAGES_FILE)
      ? fs.readFileSync(INITIAL_MESSAGES_FILE, 'utf-8')
      : '';
    const seed = {
      rawText: initialRaw.trim(),
      defaultDate: '2026-12-16',
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(MESSAGES_JSON_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  const stored = JSON.parse(fs.readFileSync(MESSAGES_JSON_FILE, 'utf-8'));
  return {
    rawText: stored.rawText || '',
    defaultDate: stored.defaultDate || '2026-12-16',
    updatedAt: stored.updatedAt || new Date().toISOString(),
  };
}

export function saveAndRecompute({ rawText, defaultDate = '2026-12-16', answeredKeys = null }) {
  ensureDir();
  const keys = answeredKeys !== null ? answeredKeys : loadRepliedKeys();
  const storePayload = {
    rawText: rawText.trim(),
    defaultDate,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(MESSAGES_JSON_FILE, JSON.stringify(storePayload, null, 2), 'utf-8');

  const computed = processWhatsappTranscript(storePayload.rawText, defaultDate, keys);
  const fullState = {
    rawText: storePayload.rawText,
    defaultDate: storePayload.defaultDate,
    updatedAt: storePayload.updatedAt,
    ...computed,
  };
  fs.writeFileSync(ORDERS_JSON_FILE, JSON.stringify(fullState, null, 2), 'utf-8');
  return fullState;
}

export function getFullState() {
  const store = loadMessageStore();
  const keys = loadRepliedKeys();
  const computed = processWhatsappTranscript(store.rawText, store.defaultDate, keys);
  const fullState = {
    rawText: store.rawText,
    defaultDate: store.defaultDate,
    updatedAt: store.updatedAt,
    ...computed,
  };
  fs.writeFileSync(ORDERS_JSON_FILE, JSON.stringify(fullState, null, 2), 'utf-8');
  return fullState;
}

export function appendMessages({ newText, messageDate = '2026-12-16' }) {
  const trimmed = (newText || '').trim();
  if (!trimmed) {
    throw new Error('Please provide at least one WhatsApp message to add.');
  }

  const store = loadMessageStore();
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const hasDateHeader = lines[0].toLowerCase().startsWith('date:');
  // Check if current transcript already ends under the same date header; add header if different or explicit
  const currentText = store.rawText.trim();
  const block = hasDateHeader
    ? lines.join('\n')
    : currentText.includes(formatDateHeader(messageDate)) && currentText.split(/Date:/i).length === 2
    ? lines.join('\n')
    : `${formatDateHeader(messageDate)}\n${lines.join('\n')}`;

  const updatedRaw = currentText ? `${currentText}\n${block}` : block;
  return saveAndRecompute({ rawText: updatedRaw, defaultDate: store.defaultDate });
}

export function resetToInitialMessages() {
  const initialRaw = fs.existsSync(INITIAL_MESSAGES_FILE)
    ? fs.readFileSync(INITIAL_MESSAGES_FILE, 'utf-8')
    : '';
  saveRepliedKeys([]);
  return saveAndRecompute({ rawText: initialRaw, defaultDate: '2026-12-16', answeredKeys: [] });
}

export function toggleReplyAnswered(messageKey) {
  const keys = new Set(loadRepliedKeys());
  if (keys.has(messageKey)) {
    keys.delete(messageKey);
  } else {
    keys.add(messageKey);
  }
  const updated = [...keys];
  saveRepliedKeys(updated);
  const store = loadMessageStore();
  return saveAndRecompute({ rawText: store.rawText, defaultDate: store.defaultDate, answeredKeys: updated });
}
