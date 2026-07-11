import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, Eraser, Copy as CopyIcon, Send, Square } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { useStore } from '@/store/useStore';
import { streamPiAgent, formatDateTime } from '@/lib/api';
import WindowPreview from '@/components/piagent/WindowPreview';
import HistoryList from '@/components/piagent/HistoryList';

const INSTRUCTION_TEMPLATE = `请基于以下飞书群聊窗口消息（共 {{count}} 条，来自 {{senders}} 等发送者）进行：
1. 提取关键信息与待办项
2. 识别提及的代码片段或技术问题
3. 给出简要行动建议

窗口消息：
{{window}}`;

export default function PiAgentPage() {
  const messages = useStore((s) => s.messages);
  const win = useStore((s) => s.window);
  const navigate = useNavigate();

  const windowMessages = useMemo(() => {
    if (!win) return [];
    return messages.filter(
      (m) => m.seq >= win.startSeq && m.seq <= win.endSeq,
    );
  }, [messages, win]);

  const windowChars = windowMessages.reduce(
    (sum, m) => sum + m.content.length,
    0,
  );

  const senders = useMemo(() => {
    const names = new Set<string>();
    windowMessages.forEach((m) => names.add(m.senderName));
    return Array.from(names);
  }, [windowMessages]);

  const [instruction, setInstruction] = useState(INSTRUCTION_TEMPLATE);
  const [response, setResponse] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<{
    chars: number;
    elapsed: number;
    doneAt?: number;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const buildInstruction = (tpl: string): string => {
    const windowText = windowMessages
      .map(
        (m) =>
          `[#${String(m.seq).padStart(3, '0')} ${m.senderName} ${m.chatType}] ${m.content}`,
      )
      .join('\n');
    return tpl
      .replace(/\{\{count\}\}/g, String(windowMessages.length))
      .replace(/\{\{chars\}\}/g, String(windowChars))
      .replace(/\{\{senders\}\}/g, senders.join(', '))
      .replace(/\{\{window\}\}/g, windowText);
  };

  const handleSend = async (): Promise<void> => {
    if (streaming) return;
    if (!win || windowMessages.length === 0) return;
    setResponse('');
    setError(null);
    setMeta(null);
    setStreaming(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const startedAt = performance.now();
    let acc = '';
    await streamPiAgent(
      win,
      buildInstruction(instruction),
      (delta) => {
        acc += delta;
        setResponse(acc);
      },
      () => {
        setStreaming(false);
        setMeta({
          chars: acc.length,
          elapsed: Math.round(performance.now() - startedAt),
          doneAt: Date.now(),
        });
      },
      (err) => {
        setStreaming(false);
        setError(err);
      },
      ctrl.signal,
    );
  };

  const handleStop = (): void => {
    abortRef.current?.abort();
    setStreaming(false);
  };

  const handleClear = (): void => {
    setResponse('');
    setError(null);
    setMeta(null);
  };

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(response);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="space-y-4">
      {/* Hero */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink-100">
            PI AGENT 处理中心
          </h1>
          <p className="font-mono text-[11px] text-amber-400 tracking-widest mt-1">
            PROCESSING CENTER · 流式 AI 响应
          </p>
        </div>
        <div className="panel rounded-sm border-amber-500/40 px-4 py-2 flex items-center gap-4">
          <div className="font-mono text-xs text-ink-300">
            <span className="text-ink-400">窗口</span>{' '}
            <span className="text-amber-400">
              SEQ{' '}
              {win ? String(win.startSeq).padStart(3, '0') : '---'}-
              {win ? String(win.endSeq).padStart(3, '0') : '---'}
            </span>
            <span className="text-ink-500 mx-2">·</span>
            <span className="text-amber-400">{windowMessages.length}</span>{' '}
            <span className="text-ink-400">条</span>
            <span className="text-ink-500 mx-2">·</span>
            <span className="text-amber-400">
              {windowChars.toLocaleString()}
            </span>{' '}
            <span className="text-ink-400">字符</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr_1fr] gap-4">
        {/* 左栏 窗口预览 */}
        <WindowPreview />

        {/* 中栏 指令编辑器 */}
        <div className="panel rounded-sm flex flex-col overflow-hidden">
          <div className="px-3 py-2 border-b border-ink-700/40 flex items-center justify-between">
            <h2 className="font-sans text-xs font-semibold tracking-wider text-ink-200">
              处理指令
            </h2>
            <span className="font-mono text-[10px] text-amber-400 tracking-widest">
              INSTRUCTION
            </span>
          </div>
          <div className="flex-1 flex flex-col p-3 gap-2">
            <div className="font-mono text-[11px] text-ink-400">
              可用变量：{' '}
              <code className="text-amber-400">{'{{count}}'}</code>{' '}
              <code className="text-amber-400">{'{{senders}}'}</code>{' '}
              <code className="text-amber-400">{'{{window}}'}</code>{' '}
              <code className="text-amber-400">{'{{chars}}'}</code>
            </div>
            <textarea
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              className="input-field flex-1 resize-none min-h-[180px] focus:border-amber-500/60 focus:ring-amber-500/30"
              spellCheck={false}
            />
            <div className="flex items-center gap-2">
              {streaming ? (
                <button onClick={handleStop} className="btn-outline">
                  <Square size={12} /> 停止
                </button>
              ) : (
                <button
                  onClick={handleSend}
                  disabled={!win || windowMessages.length === 0}
                  className="btn-amber"
                >
                  <Send size={12} /> 发送至 Pi Agent
                </button>
              )}
              {!win || windowMessages.length === 0 ? (
                <button
                  onClick={() => navigate('/')}
                  className="btn-ghost text-xs ml-auto"
                >
                  <ArrowLeft size={12} /> 返回主控台圈选窗口
                </button>
              ) : (
                <div className="ml-auto flex items-center gap-2">
                  {streaming && (
                    <>
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse-dot" />
                      <span className="font-mono text-[10px] text-amber-400 tracking-widest">
                        PI AGENT STREAMING...
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 右栏 流式响应 + 历史 */}
        <div className="flex flex-col gap-4 min-h-0">
          <div className="panel rounded-sm flex flex-col overflow-hidden flex-1 min-h-[400px]">
            <div className="px-3 py-2 border-b border-ink-700/40 flex items-center justify-between">
              <h2 className="font-sans text-xs font-semibold tracking-wider text-ink-200">
                响应
              </h2>
              <div className="flex items-center gap-1">
                <button
                  onClick={handleClear}
                  disabled={!response && !error}
                  className="btn-ghost px-2 py-1 text-[11px]"
                  title="清空"
                >
                  <Eraser size={12} /> 清空
                </button>
                <button
                  onClick={handleCopy}
                  disabled={!response}
                  className="btn-ghost px-2 py-1 text-[11px]"
                  title="复制"
                >
                  <CopyIcon size={12} /> 复制
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {error ? (
                <div className="panel-inset rounded-sm border-signal-500/40 p-3 font-mono text-xs text-signal-400">
                  错误：{error}
                </div>
              ) : response ? (
                <div
                  className={`font-sans text-sm text-ink-100 pi-md ${
                    streaming ? 'cursor-blink' : ''
                  }`}
                >
                  <ReactMarkdown>{response}</ReactMarkdown>
                </div>
              ) : streaming ? (
                <div className="space-y-2 animate-pulse">
                  <div className="h-3 bg-ink-700/40 rounded-sm w-3/4" />
                  <div className="h-3 bg-ink-700/40 rounded-sm w-full" />
                  <div className="h-3 bg-ink-700/40 rounded-sm w-5/6" />
                  <div className="h-3 bg-ink-700/40 rounded-sm w-2/3" />
                </div>
              ) : (
                <div className="font-mono text-xs text-ink-400 text-center py-8">
                  等待处理...
                </div>
              )}
            </div>
            {meta && !streaming && (
              <div className="px-3 py-2 border-t border-ink-700/40 flex items-center gap-3 font-mono text-[10px] text-ink-400">
                <span>
                  字符 <span className="text-amber-400">{meta.chars}</span>
                </span>
                <span className="text-ink-500">·</span>
                <span>
                  耗时 <span className="text-amber-400">{meta.elapsed}ms</span>
                </span>
                {meta.doneAt && (
                  <>
                    <span className="text-ink-500">·</span>
                    <span>{formatDateTime(meta.doneAt)}</span>
                  </>
                )}
              </div>
            )}
          </div>

          <HistoryList />
        </div>
      </div>
    </div>
  );
}
