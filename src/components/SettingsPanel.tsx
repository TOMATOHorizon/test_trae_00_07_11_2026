import { useState } from 'react';
import { Settings, X, Keyboard, Key, Save, RotateCcw } from 'lucide-react';
import { useAppStore } from '../stores/appStore';

export default function SettingsPanel() {
  const { showSettings, setShowSettings, hotkey, setHotkey, setShowApiKeyModal, hasApiKey } = useAppStore();
  const [recording, setRecording] = useState(false);
  const [newHotkey, setNewHotkey] = useState(hotkey);
  const [saved, setSaved] = useState(false);

  const startRecording = () => {
    setRecording(true);
    setNewHotkey('按下组合键...');

    const handler = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.key === 'Escape') {
        setRecording(false);
        setNewHotkey(hotkey);
        window.removeEventListener('keydown', handler, true);
        return;
      }

      const keys: string[] = [];
      if (e.ctrlKey || e.metaKey) keys.push('Ctrl');
      if (e.shiftKey) keys.push('Shift');
      if (e.altKey) keys.push('Alt');

      const key = e.key.toUpperCase();
      if (!['CONTROL', 'SHIFT', 'ALT', 'META'].includes(key)) {
        keys.push(key === ' ' ? 'Space' : key);
      }

      if (keys.length > 0) {
        setNewHotkey(keys.join('+'));
        setRecording(false);
        window.removeEventListener('keydown', handler, true);
      }
    };

    window.addEventListener('keydown', handler, true);
  };

  const saveHotkey = async () => {
    setHotkey(newHotkey);
    await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hotkey: newHotkey }),
    });
    localStorage.setItem('voice-ai-hotkey', newHotkey);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const resetHotkey = () => {
    const defaultKey = 'Ctrl+Shift+A';
    setNewHotkey(defaultKey);
    setHotkey(defaultKey);
    localStorage.setItem('voice-ai-hotkey', defaultKey);
  };

  if (!showSettings) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-end">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => setShowSettings(false)}
      />
      <div className="relative w-full max-w-md h-full bg-slate-900/95 border-l border-slate-700/50 shadow-2xl animate-in slide-in-from-right duration-300 overflow-y-auto">
        <div className="sticky top-0 flex items-center justify-between p-6 border-b border-slate-700/50 bg-slate-900/95 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <Settings className="w-6 h-6 text-cyan-400" />
            <h2 className="text-xl font-bold text-white">设置</h2>
          </div>
          <button
            onClick={() => setShowSettings(false)}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Keyboard className="w-4 h-4" /> 快捷键设置
            </h3>
            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50 space-y-4">
              <div>
                <label className="block text-sm text-slate-300 mb-2">激活快捷键</label>
                <div className="flex gap-2">
                  <button
                    onClick={startRecording}
                    className={`flex-1 px-4 py-3 rounded-xl border text-left font-mono transition-all ${
                      recording
                        ? 'border-cyan-500 bg-cyan-500/10 text-cyan-400 animate-pulse'
                        : 'border-slate-600 bg-slate-800 text-white hover:border-slate-500'
                    }`}
                  >
                    {recording ? '正在录制... 按键组合 (ESC取消)' : newHotkey}
                  </button>
                  <button
                    onClick={resetHotkey}
                    className="p-3 rounded-xl border border-slate-600 bg-slate-800 text-slate-400 hover:text-white hover:border-slate-500 transition-colors"
                    title="重置为默认"
                  >
                    <RotateCcw className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <button
                onClick={saveHotkey}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-medium hover:shadow-lg hover:shadow-cyan-500/25 transition-all"
              >
                <Save className="w-4 h-4" />
                {saved ? '已保存!' : '保存快捷键'}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Key className="w-4 h-4" /> API 配置
            </h3>
            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-300">API Key 状态</span>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  hasApiKey
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-red-500/20 text-red-400 border border-red-500/30'
                }`}>
                  {hasApiKey ? '已配置' : '未配置'}
                </span>
              </div>
              <button
                onClick={() => {
                  setShowSettings(false);
                  setShowApiKeyModal(true);
                }}
                className="w-full px-4 py-3 rounded-xl border border-slate-600 bg-slate-800 text-white hover:border-cyan-500 hover:bg-slate-700/50 transition-all"
              >
                {hasApiKey ? '更新 API Key' : '配置 API Key'}
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-700/50">
            <p className="text-xs text-slate-500 text-center">
              Voice AI Assistant · 基于小米 MiMo v2.5
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
