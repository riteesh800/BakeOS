import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import {
  appendMessages,
  getFullState,
  resetToInitialMessages,
  saveAndRecompute,
  toggleReplyAnswered,
} from './storage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_DIST_DIR = path.resolve(__dirname, '..', 'client', 'dist');

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'solopreneur-os-bakery' });
  });

  app.get('/api/state', (_req, res) => {
    try {
      const state = getFullState();
      res.json(state);
    } catch (err) {
      res.status(500).json({ error: err.message || 'Failed to compute bakery state' });
    }
  });

  app.post('/api/messages/append', (req, res) => {
    try {
      const { newText, messageDate } = req.body || {};
      const state = appendMessages({ newText, messageDate: messageDate || '2026-12-16' });
      res.json(state);
    } catch (err) {
      res.status(400).json({ error: err.message || 'Invalid message payload' });
    }
  });

  app.put('/api/messages', (req, res) => {
    try {
      const { rawText, defaultDate } = req.body || {};
      if (typeof rawText !== 'string') {
        return res.status(400).json({ error: 'rawText string is required' });
      }
      const state = saveAndRecompute({ rawText, defaultDate: defaultDate || '2026-12-16' });
      return res.json(state);
    } catch (err) {
      return res.status(400).json({ error: err.message || 'Failed to update transcript' });
    }
  });

  app.post('/api/messages/reset', (_req, res) => {
    try {
      const state = resetToInitialMessages();
      res.json(state);
    } catch (err) {
      res.status(500).json({ error: err.message || 'Failed to reset transcript' });
    }
  });

  app.post('/api/replies/toggle', (req, res) => {
    try {
      const { messageKey } = req.body || {};
      if (!messageKey) {
        return res.status(400).json({ error: 'messageKey is required' });
      }
      const state = toggleReplyAnswered(messageKey);
      return res.json(state);
    } catch (err) {
      return res.status(500).json({ error: err.message || 'Failed to toggle reply state' });
    }
  });

  if (fs.existsSync(CLIENT_DIST_DIR)) {
    app.use(express.static(CLIENT_DIST_DIR));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(CLIENT_DIST_DIR, 'index.html'));
    });
  }

  return app;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const PORT = Number(process.env.PORT || 3001);
  const app = createApp();
  // Ensure initial JSON files exist on startup
  getFullState();
  app.listen(PORT, () => {
    console.log(`Solopreneur OS Bakery API running at http://localhost:${PORT}`);
  });
}
