import { Router, type Request, type Response } from 'express';
import * as storage from '../lib/storage.js';
import { generateId } from '../lib/storage.js';
import * as historyStore from '../lib/historyStore.js';
import * as configStore from '../lib/configStore.js';
import { streamProcess } from '../lib/piAgentClient.js';
import type { ProcessingRecord, PiAgentChunk } from '../types.js';

const router = Router();

/**
 * POST /api/pi-agent/process
 * 将窗口内消息转发给 Pi Agent，SSE 流式响应中继
 */
router.post('/process', async (req: Request, res: Response): Promise<void> => {
  try {
    const body = req.body || {};
    const window = body.window;
    const instruction = body.instruction;

    if (
      !window ||
      typeof window.startSeq !== 'number' ||
      typeof window.endSeq !== 'number'
    ) {
      res.status(400).json({ ok: false, error: 'window { startSeq, endSeq } required' });
      return;
    }
    if (!instruction || typeof instruction !== 'string') {
      res.status(400).json({ ok: false, error: 'instruction required' });
      return;
    }

    const messages = storage.getRange(window.startSeq, window.endSeq);
    if (messages.length === 0) {
      res.status(400).json({ ok: false, error: 'no messages in window' });
      return;
    }

    const config = configStore.get();

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const send = (chunk: PiAgentChunk): void => {
      if (res.writableEnded) return;
      res.write(`data: ${JSON.stringify(chunk)}\n\n`);
    };

    let response = '';
    let sawDone = false;
    let sawError = false;
    let errorMsg = '';

    try {
      for await (const chunk of streamProcess(messages, instruction, config)) {
        send(chunk);
        if (chunk.type === 'delta' && chunk.content) {
          response += chunk.content;
        } else if (chunk.type === 'done') {
          sawDone = true;
        } else if (chunk.type === 'error') {
          sawError = true;
          errorMsg = chunk.error || 'unknown error';
        }
      }
    } catch (e) {
      sawError = true;
      errorMsg = e instanceof Error ? e.message : String(e);
      send({ type: 'error', error: errorMsg });
    }

    if (!sawDone && !sawError) {
      send({ type: 'done' });
    }

    res.end();

    const record: ProcessingRecord = {
      id: generateId(),
      window,
      messageCount: messages.length,
      charCount: response.length,
      instruction,
      response,
      createdAt: Date.now(),
      status: sawError ? 'error' : 'success',
    };
    historyStore.add(record);
  } catch (e) {
    console.error('[piAgent] process error:', e);
    if (!res.headersSent) {
      res.status(500).json({ ok: false, error: 'Server internal error' });
    } else {
      try {
        res.end();
      } catch {
        /* ignore */
      }
    }
  }
});

/**
 * GET /api/pi-agent/history
 */
router.get('/history', (_req: Request, res: Response): void => {
  try {
    res.json({ ok: true, data: historyStore.getAll() });
  } catch (e) {
    console.error('[piAgent] history error:', e);
    res.status(500).json({ ok: false, error: 'Server internal error' });
  }
});

export default router;
