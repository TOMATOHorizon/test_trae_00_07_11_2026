/**
 * local server entry file, for local development
 */
import http from 'http';
import app from './app.js';
import * as wsManager from './lib/wsManager.js';
import * as configStore from './lib/configStore.js';
import * as simulator from './lib/simulator.js';
import * as storage from './lib/storage.js';

/**
 * start server with port
 */
const PORT = (process.env.PORT as string | undefined) || 3001;

const server = http.createServer(app);

// attach WebSocket server onto the same HTTP server at /ws
wsManager.attach(server);

// storage is loaded on import; ensure it is initialized
console.log(`[server] storage ready with ${storage.getCount()} messages`);

server.listen(PORT, () => {
  console.log(`Server ready on port ${PORT}`);
  const config = configStore.get();
  if (config.simulate) {
    simulator.start();
  }
});

/**
 * close server
 */
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received');
  simulator.stop();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received');
  simulator.stop();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;
