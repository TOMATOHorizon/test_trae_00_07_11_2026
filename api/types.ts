export interface FeishuMessage {
  id: string;
  seq: number;
  msgId: string;
  chatId: string;
  chatName: string;
  chatType: 'p2p' | 'group';
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  messageType: 'text' | 'image' | 'post' | 'file' | 'other';
  content: string;
  raw?: unknown;
  receivedAt: number;
}

export type IngestibleMessage = Omit<FeishuMessage, 'id' | 'seq' | 'receivedAt'>;

export interface MessageWindow {
  startSeq: number;
  endSeq: number;
}

export interface PiAgentRequest {
  window: MessageWindow;
  instruction: string;
}

export interface PiAgentChunk {
  type: 'delta' | 'done' | 'error';
  content?: string;
  error?: string;
}

export interface ProcessingRecord {
  id: string;
  window: MessageWindow;
  messageCount: number;
  charCount: number;
  instruction: string;
  response: string;
  createdAt: number;
  status: 'success' | 'error';
}

export interface AppConfig {
  feishu: {
    appId: string;
    appSecret: string;
    verificationToken: string;
    encryptKey: string;
  };
  piAgent: {
    endpoint: string;
    apiKey: string;
    model: string;
  };
  simulate: boolean;
}

export interface Stats {
  total: number;
  windowCount: number;
  windowChars: number;
  sendersInWindow: Array<{ name: string; count: number; firstAt: number; lastAt: number }>;
}
