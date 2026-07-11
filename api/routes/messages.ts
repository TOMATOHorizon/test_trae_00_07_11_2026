import { Router, type Request, type Response } from 'express';
import * as storage from '../lib/storage.js';

const router = Router();

/**
 * GET /api/messages?start=&end=&limit=
 */
router.get('/', (req: Request, res: Response): void => {
  try {
    const start = req.query.start !== undefined ? Number(req.query.start) : undefined;
    const end = req.query.end !== undefined ? Number(req.query.end) : undefined;
    const limit = req.query.limit !== undefined ? Number(req.query.limit) : undefined;

    if (start !== undefined && end !== undefined && !Number.isNaN(start) && !Number.isNaN(end)) {
      const messages = storage.getRange(start, end);
      res.json({ ok: true, data: messages });
      return;
    }
    const messages = storage.getAll(
      limit && !Number.isNaN(limit) && limit > 0 ? limit : undefined,
    );
    res.json({ ok: true, data: messages });
  } catch (e) {
    console.error('[messages] list error:', e);
    res.status(500).json({ ok: false, error: 'Server internal error' });
  }
});

/**
 * GET /api/messages/:seq
 */
router.get('/:seq', (req: Request, res: Response): void => {
  try {
    const seq = Number(req.params.seq);
    if (Number.isNaN(seq)) {
      res.status(400).json({ ok: false, error: 'invalid seq' });
      return;
    }
    const message = storage.getBySeq(seq);
    if (!message) {
      res.status(404).json({ ok: false, error: 'Not found' });
      return;
    }
    res.json({ ok: true, data: message });
  } catch (e) {
    console.error('[messages] get error:', e);
    res.status(500).json({ ok: false, error: 'Server internal error' });
  }
});

export default router;

/**
 * stats 子路由，挂载到 /api/stats
 */
export const statsRouter = Router();

statsRouter.get('/', (req: Request, res: Response): void => {
  try {
    const start = req.query.start !== undefined ? Number(req.query.start) : undefined;
    const end = req.query.end !== undefined ? Number(req.query.end) : undefined;

    const total = storage.getCount();
    let windowCount = 0;
    let windowChars = 0;
    let sendersInWindow: Array<{
      name: string;
      count: number;
      firstAt: number;
      lastAt: number;
    }> = [];

    if (
      start !== undefined &&
      end !== undefined &&
      !Number.isNaN(start) &&
      !Number.isNaN(end)
    ) {
      const windowMessages = storage.getRange(start, end);
      windowCount = windowMessages.length;
      windowChars = windowMessages.reduce((sum, m) => sum + m.content.length, 0);
      sendersInWindow = storage.getSendersInWindow(start, end);
    }

    res.json({
      ok: true,
      data: {
        total,
        windowCount,
        windowChars,
        sendersInWindow,
      },
    });
  } catch (e) {
    console.error('[messages] stats error:', e);
    res.status(500).json({ ok: false, error: 'Server internal error' });
  }
});
