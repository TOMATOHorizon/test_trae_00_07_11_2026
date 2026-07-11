import { useState, useEffect } from 'react';
import { Key, Eye, EyeOff, Save, X } from 'lucide-react';
import { useAppStore } from '../stores/appStore';

export default function ApiKeyModal() {
  const { showApiKeyModal, setShowApiKeyModal, setHasApiKey, setBaseUrl } = useAppStore();
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrlLocal] = useState('https://api.xiaomimimo.com/v1');
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/config')
      .then(r => r.json())
      .then(config => {
        if (config.hasApiKey) {
          setHasApiKey(true);
          setShowApiKeyModal(false);
        }
        if (config.baseUrl) {
          setBaseUrlLocal(config.baseUrl);
          setBaseUrl(config.baseUrl);
        }
      })
      .catch(() => {});
  }, [setHasApiKey, setShowApiKeyModal, setBaseUrl]);

  const handleSave = async () => {
    if (!apiKey.trim()) {
      setError('请输入 API Key');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: apiKey.trim(), baseUrl }),
      });
      const data = await res.json();
      if (data.success) {
        setHasApiKey(true);
        setShowApiKeyModal(false);
        setBaseUrl(baseUrl);
      } else {
        setError(data.message || '保存失败');
      }
    } catch (e) {
      setError('网络错误，请重试');
    } finally {
      setSaving(false);
    }
  };

  if (!showApiKeyModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md mx-4 rounded-2xl bg-slate-900/95 border border-cyan-500/30 shadow-2xl shadow-cyan-500/10 p-6 animate-in zoom-in-95 duration-300">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center">
              <Key className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">配置 API Key</h2>
              <p className="text-sm text-slate-400">输入小米 MiMo API Key</p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">API Base URL</label>
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrlLocal(e.target.value)}
              placeholder="https://api.xiaomimimo.com/v1"
              className="w-full px-4 py-3 rounded-xl bg-slate-800/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">API Key</label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                placeholder="请输入您的 MiMo API Key"
                className="w-full px-4 py-3 pr-12 rounded-xl bg-slate-800/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all"
              />
              <button
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
              >
                {showKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-medium hover:shadow-lg hover:shadow-cyan-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {saving ? '保存中...' : '保存并开始'}
            </button>
          </div>

          <p className="text-xs text-slate-500 text-center pt-2">
            API Key 仅存储在服务端内存中，刷新页面后需重新输入
          </p>
        </div>
      </div>
    </div>
  );
}
