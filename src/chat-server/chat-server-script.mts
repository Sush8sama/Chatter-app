import { WebSocketServer } from 'ws';
import { ChatServer } from './chat-server.mjs';
import { createServer } from 'node:https';
import { readFileSync } from 'node:fs';
import Debug from 'debug';
const debug = Debug('chatter:chat-server-script');

const httpsServer = createServer({
  cert: readFileSync('./src/chat-server/certificates/cert.pem'),
  key: readFileSync('./src/chat-server/certificates/key.pem'),
  ca: readFileSync('./src/chat-server/certificates/csr.pem'),
});

const wsServer = new WebSocketServer({ noServer: true });
const chatServer = new ChatServer(wsServer);

httpsServer.on('upgrade', (request, socket, head) => {
  wsServer.handleUpgrade(request, socket, head, (ws) => {
    wsServer.emit('connection', ws, request);
  });
});

const PORT = 8080;
httpsServer.listen(PORT, () => {
  debug('Started chat server: current clients: %d', chatServer.server.clients.size);
});
