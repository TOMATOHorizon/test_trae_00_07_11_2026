import { Router, type Request, type Response } from 'express';
import * as configStore from '../lib/configStore.js';
import * as simulator from '../lib/simulator.js';

const router = Router();

/**
 * POST /api/simulate/inject
 * 手动注入一条模拟飞书消息
 */
router.post('/inject', (_req: Request, res: Response): void => {
  try {
    const message = simulator.injectOne();
    res.json({ ok: true, data: message });
  } catch (e) {
    console.error('[simulate] inject error:', e);
    res.status(500).json({ ok: false, error: 'Server internal error' });
  }
});

/**
 * PUT /api/simulate/toggle
 * 开关自动注入
 */
router.put('/toggle', (_req: Request, res: Response): void => {
  try {
    const current = configStore.get();
    const next = !current.simulate;
    configStore.update({ simulate: next });
    if (next) simulator.start();
    else simulator.stop();
    res.json({
      ok: true,
      data: { simulate: next, running: simulator.isRunning() },
    });
  } catch (e) {
    console.error('[simulate] toggle error:', e);
    res.status(500).json({ ok: false, error: 'Server internal error' });
  }
});

export default router;
