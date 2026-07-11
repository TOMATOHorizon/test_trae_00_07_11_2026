// 重新声明后端共享类型（避免跨目录 import 问题）。
// 与 /workspace/api/types.ts 保持一致。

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

export interface MessageWindow {
  startSeq: number;
  endSeq: number;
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
  sendersInWindow: Array<{
    name: string;
    count: number;
    firstAt: number;
    lastAt: number;
  }>;
}
