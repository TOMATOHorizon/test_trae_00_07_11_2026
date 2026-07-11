import { Mic, Settings } from 'lucide-react';
import { useAppStore } from '../stores/appStore';

export default function HotkeyButton() {
  const { toggleAssistant, setShowSettings, hasApiKey, hotkey } = useAppStore();

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-3 items-end">
      <button
        onClick={() => setShowSettings(true)}
        className="group p-3 rounded-full bg-slate-800/80 backdrop-blur-md border border-slate-700/50 text-slate-400 hover:text-white hover:bg-slate-700 hover:border-slate-600 transition-all shadow-lg"
        title="设置"
      >
        <Settings className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
      </button>

      <button
        onClick={toggleAssistant}
        className={`group relative flex items-center gap-3 px-5 py-3 rounded-full backdrop-blur-md border shadow-xl transition-all duration-300 ${
          hasApiKey
            ? 'bg-gradient-to-r from-cyan-500/90 to-purple-600/90 border-cyan-400/50 text-white hover:shadow-cyan-500/30 hover:shadow-2xl hover:scale-105'
            : 'bg-slate-800/80 border-slate-700/50 text-slate-400 hover:bg-slate-700'
        }`}
      >
        {hasApiKey && (
          <span className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-400 to-purple-500 opacity-0 group-hover:opacity-20 animate-ping" />
        )}
        <Mic className="w-5 h-5 relative z-10" />
        <span className="relative z-10 font-medium hidden sm:inline">
          {hasApiKey ? 'Voice AI' : '配置 API Key'}
        </span>
        {hasApiKey && (
          <kbd className="relative z-10 hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/20 text-xs font-mono">
            {hotkey}
          </kbd>
        )}
      </button>
    </div>
  );
}
