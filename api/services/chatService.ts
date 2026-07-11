import { configService } from './configService.js';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatRequest {
  messages: ChatMessage[];
  stream?: boolean;
  model?: string;
}

export class ChatService {
  private static getBaseUrl(): string {
    return configService.getConfig().baseUrl;
  }

  private static getApiKey(): string {
    const key = configService.getApiKey();
    if (!key) throw new Error('API Key not configured');
    return key;
  }

  static async chatStream(req: ChatRequest, onChunk: (chunk: string) => void): Promise<void> {
    const baseUrl = this.getBaseUrl();
    const apiKey = this.getApiKey();

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: req.model || 'mimo-v2.5',
        messages: [
          {
            role: 'system',
            content: '你是一个友好、专业的AI助手，请用简洁明了的中文回答用户的问题。',
          },
          ...req.messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error (${response.status}): ${errorText}`);
    }

    if (!response.body) {
      throw new Error('No response body');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          const data = trimmed.slice(6);
          if (data === '[DONE]') return;

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              onChunk(content);
            }
          } catch {
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  static async transcribe(audioBlob: Blob): Promise<string> {
    const baseUrl = this.getBaseUrl();
    const apiKey = this.getApiKey();

    const formData = new FormData();
    formData.append('file', audioBlob, 'audio.webm');
    formData.append('model', 'mimo-v2.5-asr');
    formData.append('language', 'zh');

    const response = await fetch(`${baseUrl}/audio/transcriptions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`ASR API Error (${response.status}): ${errorText}`);
    }

    const result = await response.json();
    return result.text || '';
  }
}
