import type { FeishuMessage } from '../types.js';
import type { IngestibleMessage } from '../types.js';
import { ingestMessage } from './feishuService.js';

let timer: NodeJS.Timeout | null = null;
let running = false;

const chats: Array<{ name: string; type: 'p2p' | 'group' }> = [
  { name: '研发-核心服务', type: 'group' },
  { name: '运维告警群', type: 'group' },
  { name: '产品需求评审', type: 'group' },
  { name: '飞书机器人测试群', type: 'group' },
  { name: '与林晚舟的会话', type: 'p2p' },
];

const senders = [
  '林晚舟',
  '陈默',
  'Alex Wei',
  '系统告警 Bot',
  '苏然',
  '李之昂',
  'Mia Zhang',
  '周建国',
];

const messagePool = [
  '早上好，今天站会 9:30 开始，请大家准时。',
  '【日报】昨日完成订单服务重构，今日计划接入新的限流组件。',
  '线上告警：order-svc CPU 持续 90%+，已触发自动扩容，正在排查。',
  '需求文档已更新，请大家评审：https://docs.feishu.cn/xxx',
  '谁在处理 IM-1284？客户催了两次了。',
  '我来看，10 分钟内给结论。',
  '代码片段：const debounced = useMemo(() => debounce(fn, 300), [])',
  '这个 useEffect 缺少清理函数，会有内存泄漏风险。',
  '已合并到 main，CI 跑完就发版。',
  'v1.4.2 已发布，灰度 10% 中，观察 30 分钟后全量。',
  '报错日志贴一下，我看下堆栈。',
  'TypeError: Cannot read properties of undefined (reading map) at OrderList.tsx:42',
  '这里是后端返回的 data 为 null 导致的，前端加个兜底。',
  '好的，我加 ?? [] 处理。',
  '午饭有人拼单吗？黄焖鸡 +1',
  '我 +1',
  '会议纪要已发，行动项共 5 条，负责人已 @。',
  '本周迭代评审周五 16:00，会议室 A。',
  '测试环境数据需要重置一下，找谁？',
  '找我，下午 3 点我来重置。',
  '飞书 Webhook 推送延迟有点高，平均 2s+，需要优化。',
  '消息体可以压缩，重复的 chatName 字段考虑裁掉。',
  '同意，我来优化协议。',
  'PRD 第二版已上传，新增了"信号窗口"和"Pi Agent 转发"两节。',
  '这版需求清晰多了，赞。',
  '告警已恢复，原因是上游依赖超时，已加超时降级。',
  '帮忙 review 一下 PR #234，主要是 WebSocket 重连逻辑。',
  '看到了，逻辑没问题，建议补一个单测。',
  '好的，我补上再 push。',
  '今晚值班：陈默。如有问题请直接 @。',
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomDelay(): number {
  return 4000 + Math.floor(Math.random() * 2000); // 4-6s
}

function makeMessage(): IngestibleMessage {
  const chat = randomItem(chats);
  const sender = randomItem(senders);
  const content = randomItem(messagePool);
  const isBot = sender === '系统告警 Bot';
  const r = Math.random();
  let messageType: IngestibleMessage['messageType'] = 'text';
  if (r < 0.1) messageType = 'post';
  else if (r < 0.15) messageType = 'image';

  const finalContent =
    messageType === 'image'
      ? '[图片]'
      : messageType === 'post'
        ? content
        : content;

  return {
    msgId: 'msg_' + Math.random().toString(36).slice(2, 12),
    chatId: 'oc_' + Math.random().toString(36).slice(2, 10),
    chatName: chat.name,
    chatType: chat.type,
    senderId: (isBot ? 'bot_' : 'ou_') + Math.random().toString(36).slice(2, 10),
    senderName: sender,
    messageType,
    content: finalContent,
  };
}

function tick(): void {
  ingestMessage(makeMessage());
  scheduleNext();
}

function scheduleNext(): void {
  if (!running) return;
  timer = setTimeout(tick, randomDelay());
}

export function start(): void {
  if (running) return;
  running = true;
  console.log('[simulator] started');
  scheduleNext();
}

export function stop(): void {
  running = false;
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  console.log('[simulator] stopped');
}

export function isRunning(): boolean {
  return running;
}

export function injectOne(): FeishuMessage {
  return ingestMessage(makeMessage());
}
