import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '@/store/useStore';
import { formatTime, truncate } from '@/lib/api';

export default function WindowPreview() {
  const messages = useStore((s) => s.messages);
  const win = useStore((s) => s.window);
  const navigate = useNavigate();

  const windowMessages = useMemo(() => {
    if (!win) return [];
    return messages.filter(
      (m) => m.seq >= win.startSeq && m.seq <= win.endSeq,
    );
  }, [messages, win]);

  return (
    <div className="panel rounded-sm flex flex-col h-full overflow-hidden">
      <div className="px-3 py-2 border-b border-ink-700/40 flex items-center justify-between">
        <h2 className="font-sans text-xs font-semibold tracking-wider text-ink-200">
          窗口内容
        </h2>
        <span className="font-mono text-[10px] text-amber-400 tracking-widest">
          WINDOW CONTENT · {windowMessages.length}
        </span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {!win || windowMessages.length === 0 ? (
          <div className="p-4 flex flex-col items-center justify-center gap-3 h-full text-center">
            <p className="font-mono text-xs text-ink-400">
              请先在主控台圈选信息窗口
            </p>
            <button
              onClick={() => navigate('/')}
              className="btn-outline text-xs"
            >
              <ArrowLeft size={12} /> 返回主控台
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-ink-800/60">
            {windowMessages.map((m) => (
              <li
                key={m.id}
                className="px-3 py-2 hover:bg-ink-800/30 transition-colors"
              >
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-mono text-[11px] text-amber-400">
                    #{String(m.seq).padStart(3, '0')}
                  </span>
                  <span className="font-sans text-xs font-medium text-ink-100 truncate flex-1">
                    {m.senderName}
                  </span>
                  <span className="font-mono text-[10px] text-ink-400">
                    {formatTime(m.receivedAt)}
                  </span>
                </div>
                <div className="font-sans text-xs text-ink-300 break-words">
                  {truncate(m.content.replace(/\s+/g, ' '), 80)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
