import { Router, type Request, type Response } from 'express';
import { configService } from '../services/configService.js';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  res.json(configService.getConfig());
});

router.post('/', (req: Request, res: Response) => {
  const { apiKey, baseUrl, hotkey } = req.body;

  if (apiKey !== undefined) {
    if (typeof apiKey !== 'string' || apiKey.trim().length === 0) {
      res.status(400).json({ success: false, message: 'API Key 不能为空' });
      return;
    }
    configService.setApiKey(apiKey.trim());
  }

  if (baseUrl !== undefined && typeof baseUrl === 'string') {
    configService.setBaseUrl(baseUrl.trim());
  }

  if (hotkey !== undefined && typeof hotkey === 'string') {
    configService.setHotkey(hotkey);
  }

  res.json({ success: true, config: configService.getConfig() });
});

router.delete('/', (_req: Request, res: Response) => {
  configService.clearApiKey();
  res.json({ success: true });
});

export default router;
