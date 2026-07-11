import type { FeishuMessage, PiAgentChunk, AppConfig } from '../types.js';

export async function* streamProcess(
  messages: FeishuMessage[],
  instruction: string,
  config: AppConfig,
): AsyncGenerator<PiAgentChunk> {
  const endpoint = config.piAgent.endpoint?.trim();

  if (!endpoint) {
    yield* simulateStream(messages, instruction, config);
    return;
  }

  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(config.piAgent.apiKey
          ? { Authorization: `Bearer ${config.piAgent.apiKey}` }
          : {}),
      },
      body: JSON.stringify({
        model: config.piAgent.model,
        instruction,
        messages: messages.map((m) => ({
          seq: m.seq,
          sender: m.senderName,
          chatName: m.chatName,
          content: m.content,
          receivedAt: m.receivedAt,
        })),
        stream: true,
      }),
    });

    if (!resp.ok || !resp.body) {
      yield {
        type: 'error',
        error: `upstream error: ${resp.status} ${resp.statusText}`,
      };
      return;
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (data === '[DONE]') {
          yield { type: 'done' };
          return;
        }
        try {
          const parsed = JSON.parse(data);
          const delta =
            parsed?.choices?.[0]?.delta?.content ??
            parsed?.content ??
            parsed?.delta ??
            '';
          if (delta) yield { type: 'delta', content: String(delta) };
          if (parsed?.choices?.[0]?.finish_reason) {
            yield { type: 'done' };
            return;
          }
        } catch {
          if (data) yield { type: 'delta', content: data };
        }
      }
    }
    yield { type: 'done' };
  } catch (e) {
    yield {
      type: 'error',
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

async function* simulateStream(
  messages: FeishuMessage[],
  instruction: string,
  config: AppConfig,
): AsyncGenerator<PiAgentChunk> {
  const count = messages.length;
  const first = messages[0];
  const last = messages[count - 1];
  const startSeq = first?.seq ?? 0;
  const endSeq = last?.seq ?? 0;

  const senders = Array.from(new Set(messages.map((m) => m.senderName)));
  const chats = Array.from(new Set(messages.map((m) => m.chatName)));

  const fmtTime = (t: number | undefined) =>
    t ? new Date(t).toLocaleString('zh-CN') : '-';

  const text = [
    `已接收 ${count} 条飞书消息（窗口 seq ${startSeq} → ${endSeq}），覆盖 ${chats.length} 个会话、${senders.length} 位发送者。`,
    '',
    `根据指令「${instruction}」，Pi Coding Agent（模型 ${config.piAgent.model}）完成如下分析：`,
    '',
    `1. 消息概览：窗口共 ${count} 条，时间跨度 ${fmtTime(first?.receivedAt)} 至 ${fmtTime(last?.receivedAt)}。`,
    `2. 发送者分布：${senders.join('、')}。`,
    `3. 会话分布：${chats.join('、')}。`,
    `4. 内容摘要：本窗口消息围绕研发协作展开，包含需求讨论、问题排查与日报同步；其中 ${count} 条消息中存在若干待跟进项与未闭环问题，建议优先处理告警类与阻塞性反馈。`,
    `5. 行动建议：①梳理待办并指派负责人；②对未闭环问题建立跟踪任务；③同步关键结论到群公告。`,
    '',
    '注意：当前为模拟响应（未配置真实 Pi Agent endpoint），如需接入真实模型请在「配置」中填写 endpoint。',
  ].join('\n');

  const chunkSize = 3;
  for (let i = 0; i < text.length; i += chunkSize) {
    yield { type: 'delta', content: text.slice(i, i + chunkSize) };
    await new Promise((r) => setTimeout(r, 20));
  }
  yield { type: 'done' };
}
