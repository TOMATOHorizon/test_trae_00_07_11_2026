import { Router, type Request, type Response } from 'express';
import { handleEvent } from '../lib/feishuService.js';

const router = Router();

/**
 * POST /webhook/feishu
 * 飞书事件回调入口
 */
router.post('/feishu', (req: Request, res: Response): void => {
  try {
    const result = handleEvent(req.body);
    if ('challenge' in result) {
      res.json({ challenge: result.challenge });
      return;
    }
    if (result.ok) {
      res.json({ ok: true, message: result.message });
    } else {
      res.json({ ok: false, skip: true, reason: result.reason });
    }
    return;
  } catch (e) {
    console.error('[webhook] error:', e);
    res.status(500).json({ ok: false, error: 'Server internal error' });
  }
});

export default router;
