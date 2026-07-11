import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { getHistory } from '@/lib/api';
import { formatDateTime, truncate } from '@/lib/api';
import type { ProcessingRecord } from '@/lib/types';

export default function HistoryList(): JSX.Element {
  const [records, setRecords] = useState<ProcessingRecord[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await getHistory();
        if (!cancelled) setRecords(r);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="panel rounded-sm flex flex-col h-full overflow-hidden">
      <div className="px-3 py-2 border-b border-ink-700/40 flex items-center justify-between">
        <h2 className="font-sans text-xs font-semibold tracking-wider text-ink-200">
          历史
        </h2>
        <span className="font-mono text-[10px] text-amber-400 tracking-widest">
          HISTORY · {records.length}
        </span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {records.length === 0 ? (
          <div className="p-4 font-mono text-xs text-ink-400 text-center">
            暂无处理记录
          </div>
        ) : (
          <ul className="divide-y divide-ink-800/60">
            {records.map((r) => (
              <li key={r.id} className="px-3 py-2">
                <button
                  onClick={() =>
                    setExpanded((p) => (p === r.id ? null : r.id))
                  }
                  className="w-full flex items-start gap-2 text-left"
                >
                  {expanded === r.id ? (
                    <ChevronDown size={12} className="mt-0.5 text-ink-400" />
                  ) : (
                    <ChevronRight size={12} className="mt-0.5 text-ink-400" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[10px] text-ink-400">
                        {formatDateTime(r.createdAt)}
                      </span>
                      <span
                        className={`tag ${
                          r.status === 'success'
                            ? 'border-phosphor-500/40 text-phosphor-400'
                            : 'border-signal-500/40 text-signal-400'
                        }`}
                      >
                        {r.status}
                      </span>
                      <span className="font-mono text-[10px] text-amber-400">
                        SEQ {r.window.startSeq}-{r.window.endSeq}
                      </span>
                    </div>
                    <div className="font-sans text-xs text-ink-300 mt-0.5 truncate">
                      {truncate(r.instruction.replace(/\s+/g, ' '), 50)}
                    </div>
                  </div>
                </button>
                {expanded === r.id && (
                  <div className="mt-2 ml-5 panel-inset rounded-sm p-2">
                    <div className="font-mono text-[10px] text-ink-400 mb-1">
                      响应 · {r.charCount.toLocaleString()} 字符 ·{' '}
                      {r.messageCount} 条消息
                    </div>
                    <pre className="font-sans text-xs text-ink-200 whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                      {r.response}
                    </pre>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
