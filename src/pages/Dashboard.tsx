import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { getConfig, getMessages, getStats } from '@/lib/api';
import SignalColumn from '@/components/dashboard/SignalColumn';
import MessageStream from '@/components/dashboard/MessageStream';
import WindowSelector from '@/components/dashboard/WindowSelector';
import MetaPanel from '@/components/dashboard/MetaPanel';

export default function Dashboard() {
  const messages = useStore((s) => s.messages);
  const setMessages = useStore((s) => s.setMessages);
  const setConfig = useStore((s) => s.setConfig);
  const setStats = useStore((s) => s.setStats);
  const win = useStore((s) => s.window);
  const selectedSeq = useStore((s) => s.selectedSeq);
  const setSelectedSeq = useStore((s) => s.setSelectedSeq);

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  // 初始化拉取
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [msgs, cfg] = await Promise.all([getMessages(), getConfig()]);
        if (cancelled) return;
        setMessages(msgs);
        setConfig(cfg);
        try {
          const w = useStore.getState().window;
          const s = w
            ? await getStats(w.startSeq, w.endSeq)
            : await getStats();
          if (!cancelled) setStats(s);
        } catch {
          /* stats 非关键 */
        }
      } catch (e) {
        if (!cancelled) setErr((e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setMessages, setConfig, setStats]);

  const minSeq = messages.length > 0 ? messages[0].seq : 0;
  const maxSeq = messages.length > 0 ? messages[messages.length - 1].seq : 0;

  const windowMessages = useMemo(() => {
    if (!win) return [];
    return messages.filter((m) => m.seq >= win.startSeq && m.seq <= win.endSeq);
  }, [messages, win]);

  const windowChars = windowMessages.reduce(
    (sum, m) => sum + m.content.length,
    0,
  );

  return (
    <div className="space-y-4">
      {/* Hero 信息 */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink-100">
            实时信号流
          </h1>
          <p className="font-mono text-[11px] text-ink-400 tracking-widest mt-1">
            SIGNAL STREAM · 实时接收飞书消息
          </p>
        </div>
        <div className="panel rounded-sm border-phosphor-500/40 px-4 py-2 flex items-center gap-4">
          <div className="font-mono text-xs text-ink-300">
            <span className="text-ink-400">信息窗口</span>{' '}
            <span className="text-phosphor-400">
              SEQ {win ? String(win.startSeq).padStart(3, '0') : '---'} —{' '}
              {win ? String(win.endSeq).padStart(3, '0') : '---'}
            </span>
            <span className="text-ink-500 mx-2">·</span>
            <span className="text-phosphor-400">{windowMessages.length}</span>{' '}
            <span className="text-ink-400">条</span>
            <span className="text-ink-500 mx-2">·</span>
            <span className="text-phosphor-400">
              {windowChars.toLocaleString()}
            </span>{' '}
            <span className="text-ink-400">字符</span>
          </div>
          <button
            onClick={() => navigate('/pi-agent')}
            disabled={windowMessages.length === 0}
            className="btn-primary"
          >
            转发至 Pi Agent <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {err && (
        <div className="panel rounded-sm border-signal-500/50 px-3 py-2 text-xs text-signal-400 font-mono">
          加载错误：{err}
        </div>
      )}

      {loading ? (
        <div className="panel rounded-sm p-8 text-center font-mono text-sm text-ink-400">
          正在初始化信号流...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr_320px] gap-4">
          <SignalColumn
            messages={messages}
            window={win}
            selectedSeq={selectedSeq}
            onSelect={setSelectedSeq}
          />
          <div className="flex flex-col gap-3 min-h-[60vh]">
            <MessageStream
              ref={scrollRef}
              messages={messages}
              window={win}
              selectedSeq={selectedSeq}
              onSelect={setSelectedSeq}
            />
            <WindowSelector minSeq={minSeq} maxSeq={maxSeq} />
          </div>
          <MetaPanel />
        </div>
      )}
    </div>
  );
}
