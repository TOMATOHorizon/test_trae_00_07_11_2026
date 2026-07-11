import type { FeishuMessage } from '../types.js';
import type { IngestibleMessage } from '../types.js';
import * as storage from './storage.js';
import { broadcast } from './wsManager.js';

export type { IngestibleMessage } from '../types.js';

type HandleResult = {
  challenge?: string;
  ok?: boolean;
  skip?: boolean;
  reason?: string;
  message?: FeishuMessage;
};

export function ingestMessage(partial: IngestibleMessage): FeishuMessage {
  const message = storage.add(partial);
  broadcast('message', message);
  return message;
}

function parseContent(
  rawContent: unknown,
  messageType: string,
): string {
  if (typeof rawContent !== 'string' || rawContent === '') return '';
  try {
    const parsed = JSON.parse(rawContent);
    if (messageType === 'text') {
      return typeof parsed?.text === 'string' ? parsed.text : '';
    }
    if (messageType === 'post') {
      const parts: string[] = [];
      if (parsed?.title) parts.push(String(parsed.title));
      const content = parsed?.content ?? parsed?.rich_text;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (!Array.isArray(block)) continue;
          for (const node of block) {
            if (!node || typeof node !== 'object') continue;
            if (typeof node.text === 'string') parts.push(node.text);
            else if (node.tag === 'at' && node.user_id)
              parts.push(`@${node.user_id}`);
          }
        }
      }
      return parts.join('');
    }
    if (messageType === 'image') return '[图片]';
    if (messageType === 'file') return '[文件]';
    if (typeof parsed === 'string') return parsed;
    return JSON.stringify(parsed);
  } catch {
    return rawContent;
  }
}

function normalizeMessageType(
  raw: unknown,
): FeishuMessage['messageType'] {
  if (
    raw === 'text' ||
    raw === 'image' ||
    raw === 'post' ||
    raw === 'file'
  ) {
    return raw;
  }
  return 'other';
}

export function handleEvent(body: unknown): HandleResult {
  if (body && typeof body === 'object' && (body as any).type === 'url_verification') {
    const challenge = (body as any).challenge;
    return { challenge: typeof challenge === 'string' ? challenge : '' };
  }

  if (!body || typeof body !== 'object') {
    return { ok: false, skip: true, reason: 'invalid body' };
  }

  const b = body as Record<string, any>;
  const header = b.header || {};
  const eventType = header.event_type;
  if (eventType !== 'im.message.receive_v1') {
    return { ok: false, skip: true, reason: `ignored event: ${eventType || 'unknown'}` };
  }

  const event = b.event || {};
  const message = event.message || {};
  const sender = event.sender || {};
  const senderId = sender.sender_id || {};
  const chat = event.chat || {};

  const chatId: string = typeof message.chat_id === 'string' ? message.chat_id : '';
  const chatType: 'p2p' | 'group' =
    message.chat_type === 'group' ? 'group' : 'p2p';
  const msgId: string = typeof message.message_id === 'string' ? message.message_id : '';
  const messageType = normalizeMessageType(message.message_type);
  const content = parseContent(message.content, message.message_type || 'text');

  const senderIdVal: string =
    typeof senderId.open_id === 'string' && senderId.open_id
      ? senderId.open_id
      : typeof senderId.user_id === 'string'
        ? senderId.user_id
        : '';
  const senderName: string =
    typeof senderId.name === 'string' && senderId.name ? senderId.name : '未知';
  const chatName: string =
    typeof chat.name === 'string' && chat.name
      ? chat.name
      : chatType === 'p2p'
        ? senderName
        : '未知群聊';

  const feishuMessage = ingestMessage({
    msgId,
    chatId,
    chatName,
    chatType,
    senderId: senderIdVal,
    senderName,
    messageType,
    content,
    raw: body,
  });

  return { ok: true, message: feishuMessage };
}
