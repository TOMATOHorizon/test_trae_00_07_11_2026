import { Router, type Request, type Response } from 'express';
import { ChatService } from '../services/chatService.js';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  try {
    const { messages, stream = true } = req.body;

    if (!Array.isArray(messages)) {
      res.status(400).json({ success: false, message: 'messages 必须是数组' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    await ChatService.chatStream(
      { messages, stream },
      (chunk: string) => {
        res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
      }
    );

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Chat error:', message);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message });
    } else {
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }
});

export default router;
