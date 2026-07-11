import type { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';

export type BroadcastType = 'message' | 'stats' | 'config';

let wss: WebSocketServer | null = null;

export function attach(server: HttpServer): void {
  wss = new WebSocketServer({ server, path: '/ws' });
  wss.on('connection', (socket) => {
    socket.on('message', () => {
      // ignore inbound messages from clients; this is a push-only channel
    });
    socket.on('error', () => {
      /* swallow client errors */
    });
  });
  wss.on('error', (err) => {
    console.error('[ws] server error:', err);
  });
  console.log('[ws] WebSocket server attached at /ws');
}

export function broadcast(type: BroadcastType, payload: unknown): void {
  if (!wss) return;
  const data = JSON.stringify({ type, payload });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

export function getClientCount(): number {
  return wss?.clients.size ?? 0;
}
