import { useEffect, useState } from 'react';
import { Bot, Copy as CopyIcon, MessageSquare, Save, Zap } from 'lucide-react';
import { getConfig, updateConfig, injectOne, toggleSimulate } from '@/lib/api';
import { useStore } from '@/store/useStore';
import type { AppConfig } from '@/lib/types';

const DEFAULT_CONFIG: AppConfig = {
  feishu: { appId: '', appSecret: '', verificationToken: '', encryptKey: '' },
  piAgent: { endpoint: '', apiKey: '', model: 'pi-coding-agent' },
  simulate: false,
};

export default function ConfigPage() {
  const setConfigStore = useStore((s) => s.setConfig);
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [injecting, setInjecting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const c = await getConfig();
        if (!cancelled) setConfig(c);
      } catch {
        /* ignore */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const showToast = (msg: string): void => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleSave = async (): Promise<void> => {
    setSaving(true);
    try {
      const updated = await updateConfig(config);
      setConfig(updated);
      setConfigStore(updated);
      showToast('配置已保存');
    } catch (e) {
      showToast(`保存失败：${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSimulate = async (): Promise<void> => {
    try {
      const r = await toggleSimulate();
      setConfig((c) => ({ ...c, simulate: r.simulate }));
      setConfigStore({ ...config, simulate: r.simulate });
      showToast(r.simulate ? '自动注入已开启' : '自动注入已关闭');
    } catch (e) {
      showToast(`切换失败：${(e as Error).message}`);
    }
  };

  const handleInject = async (): Promise<void> => {
    setInjecting(true);
    try {
      await injectOne();
      showToast('已注入一条模拟消息');
    } catch (e) {
      showToast(`注入失败：${(e as Error).message}`);
    } finally {
      setInjecting(false);
    }
  };

  const copyWebhook = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/webhook/feishu`);
      showToast('Webhook URL 已复制');
    } catch {
      /* ignore */
    }
  };

  const patchFeishu = (p: Partial<AppConfig['feishu']>): void =>
    setConfig((c) => ({ ...c, feishu: { ...c.feishu, ...p } }));
  const patchPi = (p: Partial<AppConfig['piAgent']>): void =>
    setConfig((c) => ({ ...c, piAgent: { ...c.piAgent, ...p } }));

  if (loading) {
    return (
      <div className="panel rounded-sm p-8 text-center font-mono text-sm text-ink-400">
        正在加载配置...
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20">
      <div>
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink-100">
          接入配置
        </h1>
        <p className="font-mono text-[11px] text-ink-400 tracking-widest mt-1">
          CONFIGURATION · 飞书凭证 / Pi Agent 端点 / 模拟器
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 飞书凭证 */}
        <section className="panel rounded-sm p-4">
          <div className="flex items-center gap-2 mb-3">
            <MessageSquare size={14} className="text-phosphor-400" />
            <h2 className="font-sans text-sm font-semibold text-ink-100">
              飞书应用凭证
            </h2>
            <span className="font-mono text-[10px] text-ink-400 tracking-widest ml-auto">
              FEISHU CREDENTIALS
            </span>
          </div>
          <div className="space-y-3">
            <Field label="App ID">
              <input
                className="input-field"
                value={config.feishu.appId}
                onChange={(e) => patchFeishu({ appId: e.target.value })}
                placeholder="cli_xxxxx"
              />
            </Field>
            <Field label="App Secret">
              <input
                type="password"
                className="input-field"
                value={config.feishu.appSecret}
                onChange={(e) => patchFeishu({ appSecret: e.target.value })}
                placeholder="••••••••"
              />
            </Field>
            <Field label="Verification Token">
              <input
                type="password"
                className="input-field"
                value={config.feishu.verificationToken}
                onChange={(e) =>
                  patchFeishu({ verificationToken: e.target.value })
                }
                placeholder="••••••••"
              />
            </Field>
            <Field label="Encrypt Key">
              <input
                type="password"
                className="input-field"
                value={config.feishu.encryptKey}
                onChange={(e) => patchFeishu({ encryptKey: e.target.value })}
                placeholder="••••••••"
              />
            </Field>
            <Field label="Webhook URL">
              <div className="flex items-center gap-2">
                <code className="input-field flex-1 text-ink-300">
                  {window.location.origin}/webhook/feishu
                </code>
                <button
                  onClick={copyWebhook}
                  className="btn-outline px-2 py-2"
                  title="复制"
                >
                  <CopyIcon size={14} />
                </button>
              </div>
            </Field>
          </div>
        </section>

        {/* Pi Agent 端点 */}
        <section className="panel rounded-sm p-4 border-amber-500/30">
          <div className="flex items-center gap-2 mb-3">
            <Bot size={14} className="text-amber-400" />
            <h2 className="font-sans text-sm font-semibold text-ink-100">
              Pi Coding Agent 端点
            </h2>
            <span className="font-mono text-[10px] text-amber-400 tracking-widest ml-auto">
              PI AGENT ENDPOINT
            </span>
          </div>
          <div className="space-y-3">
            <Field label="Endpoint URL">
              <input
                className="input-field"
                value={config.piAgent.endpoint}
                onChange={(e) => patchPi({ endpoint: e.target.value })}
                placeholder="https://..."
              />
            </Field>
            <Field label="API Key">
              <input
                type="password"
                className="input-field"
                value={config.piAgent.apiKey}
                onChange={(e) => patchPi({ apiKey: e.target.value })}
                placeholder="••••••••"
              />
            </Field>
            <Field label="Model">
              <input
                className="input-field"
                value={config.piAgent.model}
                onChange={(e) => patchPi({ model: e.target.value })}
                placeholder="pi-coding-agent"
              />
            </Field>
            <p className="font-mono text-[11px] text-ink-400">
              留空 Endpoint 将启用模拟流式响应（演示用）。
            </p>
          </div>
        </section>

        {/* 模拟注入 */}
        <section className="panel rounded-sm p-4 lg:col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <Zap size={14} className="text-phosphor-400" />
            <h2 className="font-sans text-sm font-semibold text-ink-100">
              模拟信号注入
            </h2>
            <span className="font-mono text-[10px] text-ink-400 tracking-widest ml-auto">
              SIMULATOR
            </span>
          </div>
          <div className="flex items-center gap-4 flex-wrap">
            <button
              onClick={handleToggleSimulate}
              className={`relative w-12 h-6 rounded-full border transition-colors ${
                config.simulate
                  ? 'bg-phosphor-500/30 border-phosphor-500/60'
                  : 'bg-ink-800 border-ink-600'
              }`}
              aria-label="toggle simulate"
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full transition-transform ${
                  config.simulate
                    ? 'translate-x-6 bg-phosphor-500'
                    : 'translate-x-0.5 bg-ink-400'
                }`}
              />
            </button>
            <div className="flex flex-col">
              <span className="font-sans text-sm text-ink-100">
                自动注入 {config.simulate ? '已开启' : '已关闭'}
              </span>
              <span className="font-mono text-[10px] text-ink-400">
                开启后每 4–6 秒注入一条模拟飞书消息
              </span>
            </div>
            <button
              onClick={handleInject}
              disabled={injecting}
              className="btn-outline ml-auto"
            >
              {injecting ? '注入中...' : '立即注入一条'}
            </button>
          </div>
        </section>
      </div>

      {/* 底部保存按钮 */}
      <div className="fixed bottom-4 right-6 flex items-center gap-3">
        {toast && (
          <span className="font-mono text-xs text-phosphor-400 bg-ink-900/80 border border-phosphor-500/40 px-3 py-2 rounded-sm shadow-phosphor animate-fade-in-down">
            {toast}
          </span>
        )}
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary"
        >
          <Save size={14} /> {saving ? '保存中...' : '保存配置'}
        </button>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="font-mono text-[11px] text-ink-400 mb-1 block tracking-wider">
        {label}
      </span>
      {children}
    </label>
  );
}
