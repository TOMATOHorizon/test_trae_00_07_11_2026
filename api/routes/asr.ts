import { Router, type Request, type Response } from 'express';
import { ChatService } from '../services/chatService.js';

const router = Router();

router.post('/transcribe', async (req: Request, res: Response) => {
  try {
    if (!req.body || !req.body.audio) {
      res.status(400).json({ success: false, message: '缺少音频数据' });
      return;
    }

    const audioData = Buffer.from(req.body.audio, 'base64');
    const blob = new Blob([audioData], { type: req.body.mimeType || 'audio/webm' });
    
    const text = await ChatService.transcribe(blob);
    res.json({ success: true, text });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('ASR error:', message);
    res.status(500).json({ success: false, message });
  }
});

export default router;
