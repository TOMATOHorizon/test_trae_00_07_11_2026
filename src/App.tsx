import { useEffect } from 'react';
import { Mic, Keyboard, Sparkles, Zap, MessageSquare, Settings as SettingsIcon } from 'lucide-react';
import { useHotkey } from './hooks/useHotkey';
import { useAppStore } from './stores/appStore';
import ApiKeyModal from './components/ApiKeyModal';
import SettingsPanel from './components/SettingsPanel';
import HotkeyButton from './components/HotkeyButton';
import VoiceAssistant from './components/VoiceAssistant';

function App() {
  useHotkey();
  const { setHasApiKey, setShowApiKeyModal, hasApiKey, setHotkey, toggleAssistant } = useAppStore();

  useEffect(() => {
    const savedHotkey = localStorage.getItem('voice-ai-hotkey');
    if (savedHotkey) {
      setHotkey(savedHotkey);
    }

    fetch('/api/config')
      .then(r => r.json())
      .then(config => {
        if (config.hasApiKey) {
          setHasApiKey(true);
          setShowApiKeyModal(false);
        }
        if (config.hotkey) {
          setHotkey(config.hotkey);
        }
      })
      .catch(() => {});
  }, [setHasApiKey, setShowApiKeyModal, setHotkey]);

  const features = [
    {
      icon: <Mic className="w-6 h-6" />,
      title: '语音识别',
      desc: '基于 MiMo-v2.5-asr 模型，支持实时流式语音转文字，识别准确率高，响应迅速。',
    },
    {
      icon: <Sparkles className="w-6 h-6" />,
      title: '智能问答',
      desc: '接入 MiMo-v2.5 大语言模型，支持多轮对话，流式输出回答，体验自然流畅。',
    },
    {
      icon: <Keyboard className="w-6 h-6" />,
      title: '热键激活',
      desc: '按下预设快捷键即可随时唤起助手，不打断当前工作流，高效便捷。',
    },
    {
      icon: <Zap className="w-6 h-6" />,
      title: '实时响应',
      desc: '流式传输技术，语音识别和AI回答实时呈现，无需等待完整处理。',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 bg-grid bg-glow relative overflow-hidden">
      <div className="relative z-10 min-h-screen flex flex-col">
        <header className="flex items-center justify-between px-6 py-4 lg:px-12">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center shadow-lg shadow-cyan-500/25">
              <Mic className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Voice AI</h1>
              <p className="text-xs text-slate-500">Powered by MiMo</p>
            </div>
          </div>
          <button
            onClick={() => useAppStore.getState().setShowSettings(true)}
            className="p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/50 text-slate-400 hover:text-white hover:bg-slate-700/50 transition-all"
          >
            <SettingsIcon className="w-5 h-5" />
          </button>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 lg:px-12">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-sm font-medium mb-6">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              Xiaomi MiMo v2.5 驱动
            </div>

            <h2 className="text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
              随时唤起的
              <span className="bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 bg-clip-text text-transparent">
                {' '}语音AI助手
              </span>
            </h2>

            <p className="text-lg text-slate-400 mb-10 leading-relaxed">
              按下 <kbd className="px-3 py-1.5 mx-1 rounded-lg bg-slate-800 border border-slate-700 text-cyan-400 font-mono text-sm">{useAppStore.getState().hotkey}</kbd> 即可激活，
              通过语音与 AI 实时对话，快速获取答案。支持流式语音识别与流式回答输出。
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={toggleAssistant}
                className="group flex items-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-semibold text-lg shadow-xl shadow-cyan-500/25 hover:shadow-2xl hover:shadow-cyan-500/30 hover:scale-105 transition-all duration-300"
              >
                <MessageSquare className="w-5 h-5 group-hover:scale-110 transition-transform" />
                {hasApiKey ? '开始对话' : '配置 API Key'}
              </button>
              {!hasApiKey && (
                <button
                  onClick={() => setShowApiKeyModal(true)}
                  className="px-6 py-4 rounded-2xl bg-slate-800/50 border border-slate-700 text-slate-300 font-medium hover:bg-slate-700/50 hover:border-slate-600 transition-all"
                >
                  输入 API Key
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-6xl">
            {features.map((feature, i) => (
              <div
                key={i}
                className="group p-6 rounded-2xl bg-slate-900/60 backdrop-blur-sm border border-slate-800 hover:border-cyan-500/30 hover:bg-slate-900/80 transition-all duration-300 hover:shadow-xl hover:shadow-cyan-500/5"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-600/20 flex items-center justify-center text-cyan-400 mb-4 group-hover:scale-110 group-hover:from-cyan-500/30 group-hover:to-purple-600/30 transition-all duration-300">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 text-center">
            <div className="inline-flex items-center gap-6 px-6 py-3 rounded-2xl bg-slate-900/40 border border-slate-800">
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <kbd className="px-2 py-1 rounded bg-slate-800 text-slate-400 font-mono text-xs">ESC</kbd>
                <span>关闭面板</span>
              </div>
              <div className="w-px h-4 bg-slate-700" />
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <span>点击麦克风开始录音</span>
              </div>
              <div className="w-px h-4 bg-slate-700" />
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <span>支持拖拽窗口</span>
              </div>
            </div>
          </div>
        </main>

        <footer className="px-6 py-6 text-center text-slate-600 text-sm">
          <p>Voice AI Assistant · 基于小米 MiMo v2.5 模型 · 您的 API Key 安全存储在本地服务</p>
        </footer>
      </div>

      <ApiKeyModal />
      <SettingsPanel />
      <HotkeyButton />
      <VoiceAssistant />
    </div>
  );
}

export default App;
