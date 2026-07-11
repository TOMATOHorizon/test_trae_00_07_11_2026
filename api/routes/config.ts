import { Router, type Request, type Response } from 'express';
import * as configStore from '../lib/configStore.js';
import { broadcast } from '../lib/wsManager.js';
import * as simulator from '../lib/simulator.js';

const router = Router();

/**
 * GET /api/config
 */
router.get('/', (_req: Request, res: Response): void => {
  try {
    res.json({ ok: true, data: configStore.get() });
  } catch (e) {
    console.error('[config] get error:', e);
    res.status(500).json({ ok: false, error: 'Server internal error' });
  }
});

/**
 * PUT /api/config
 */
router.put('/', (req: Request, res: Response): void => {
  try {
    const before = configStore.get();
    const updated = configStore.update(req.body || {});
    broadcast('config', updated);

    if (before.simulate !== updated.simulate) {
      if (updated.simulate) simulator.start();
      else simulator.stop();
    }

    res.json({ ok: true, data: updated });
  } catch (e) {
    console.error('[config] update error:', e);
    res.status(500).json({ ok: false, error: 'Server internal error' });
  }
});

export default router;
