import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Radio } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatTime } from '@/lib/api';

const NAV_ITEMS = [
  { to: '/', label: '监测主控台' },
  { to: '/pi-agent', label: 'Pi Agent' },
  { to: '/config', label: '接入配置' },
];

export default function TopBar() {
  const wsConnected = useStore((s) => s.wsConnected);
  const messages = useStore((s) => s.messages);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const msgCount = messages.length;

  return (
    <header className="sticky top-0 z-40 h-14 bg-ink-950/85 backdrop-blur-md border-b border-ink-700/50">
      <div className="flex h-full items-center justify-between px-6 max-w-[1600px] mx-auto">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-sm bg-phosphor-500/10 border border-phosphor-500/40 flex items-center justify-center shadow-phosphor">
            <Radio size={16} className="text-phosphor-400" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-sans font-semibold tracking-tight text-ink-100 text-sm">
              飞书信号 · 监测控制台
            </span>
            <span className="font-mono text-[10px] text-ink-400 tracking-widest">
              FEISHU SIGNAL CONSOLE
            </span>
          </div>
        </div>

        {/* 导航 */}
        <nav className="flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-phosphor-400'
                    : 'text-ink-300 hover:text-ink-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  {isActive && (
                    <span className="absolute left-2 right-2 -bottom-[1px] h-px bg-phosphor-500 shadow-phosphor" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* 状态 */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                wsConnected
                  ? 'bg-phosphor-500 animate-pulse-dot'
                  : 'bg-signal-500'
              }`}
            />
            <span
              className={`font-mono text-[10px] tracking-widest ${
                wsConnected ? 'text-phosphor-400' : 'text-signal-400'
              }`}
            >
              {wsConnected ? 'LIVE' : 'OFFLINE'}
            </span>
          </div>
          <div className="font-mono text-xs text-ink-300">
            MSG:{' '}
            <span className="text-phosphor-400">
              {String(msgCount).padStart(3, '0')}
            </span>
          </div>
          <div className="font-mono text-xs text-ink-400">{formatTime(now)}</div>
        </div>
      </div>
      {/* 底部磷光渐变线 */}
      <div className="h-px bg-gradient-to-r from-transparent via-phosphor-500/60 to-transparent" />
    </header>
  );
}
