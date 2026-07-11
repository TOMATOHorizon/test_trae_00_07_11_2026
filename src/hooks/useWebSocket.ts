import { useEffect, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { getStats } from '@/lib/api';
import type { AppConfig, FeishuMessage, Stats } from '@/lib/types';

interface WsEnvelope {
  type: 'message' | 'stats' | 'config';
  payload: unknown;
}

const RECONNECT_DELAY = 3000;

/**
 * 连接 ws://localhost:3001/ws，自动重连，转发 message/stats/config 到 store。
 * 组件卸载时关闭。
 */
export function useWebSocket(): void {
  const addMessage = useStore((s) => s.addMessage);
  const setStats = useStore((s) => s.setStats);
  const setConfig = useStore((s) => s.setConfig);
  const setWsConnected = useStore((s) => s.setWsConnected);
  const win = useStore((s) => s.window);
  const winRef = useRef(win);
  winRef.current = win;

  useEffect(() => {
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let closed = false;

    const refreshStats = async (): Promise<void> => {
      try {
        const w = winRef.current;
        const s: Stats = w
          ? await getStats(w.startSeq, w.endSeq)
          : await getStats();
        setStats(s);
      } catch {
        /* ignore */
      }
    };

    const connect = (): void => {
      const url =
        import.meta.env.VITE_WS_URL ||
        `ws://${globalThis.location.hostname}:3001/ws`;
      socket = new WebSocket(url);

      socket.onopen = () => {
        setWsConnected(true);
        refreshStats();
      };

      socket.onmessage = (ev) => {
        let env: WsEnvelope | null = null;
        try {
          env = JSON.parse(ev.data) as WsEnvelope;
        } catch {
          return;
        }
        if (!env || !env.type) return;
        if (env.type === 'message') {
          addMessage(env.payload as FeishuMessage);
          refreshStats();
        } else if (env.type === 'stats') {
          setStats(env.payload as Stats);
        } else if (env.type === 'config') {
          setConfig(env.payload as AppConfig);
        }
      };

      socket.onerror = () => {
        // 错误会触发 onclose
      };

      socket.onclose = () => {
        setWsConnected(false);
        if (closed) return;
        reconnectTimer = setTimeout(connect, RECONNECT_DELAY);
      };
    };

    connect();

    return () => {
      closed = true;
      if (reconnectTimer !== null) clearTimeout(reconnectTimer);
      if (socket) {
        socket.onclose = null;
        socket.onerror = null;
        socket.onmessage = null;
        socket.onopen = null;
        if (socket.readyState === WebSocket.OPEN ||
            socket.readyState === WebSocket.CONNECTING) {
          socket.close();
        }
      }
    };
  }, [addMessage, setStats, setConfig, setWsConnected]);
}
