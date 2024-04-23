import { WebSocketServer } from 'ws';
import { ChatServer } from './chat-server.mjs';
import { createServer } from 'node:https';
import { readFileSync } from 'node:fs';
import Debug from 'debug';
import { clearLine, printOnScreenCoördinate } from '../chat-client-ui/ui-commands.mjs';
import { argv } from 'node:process';
const debug = Debug('chatter:chat-server-script');

const httpsServer = createServer({
  cert: readFileSync('./src/chat-server/certificates/cert.pem'),
  key: readFileSync('./src/chat-server/certificates/key.pem'),
});

let eMailVerification: boolean = true;
if (argv.length > 2 && argv[2] === 'noemail') eMailVerification = false;

const wsServer = new WebSocketServer({ noServer: true });
const PRODUCTION = true;
const chatServer = new ChatServer(wsServer, undefined, PRODUCTION, eMailVerification);

httpsServer.on('upgrade', (request, socket, head) => {
  wsServer.handleUpgrade(request, socket, head, (ws) => {
    wsServer.emit('connection', ws, request);
  });
});

const PORT = 8080;
httpsServer.listen(PORT, () => {
  debug('Started chat server: current clients: %d', chatServer.server.clients.size);
});

//server persistency for different stop signals
//signals: https://www.gnu.org/software/libc/manual/html_node/Termination-Signals.html

//e.g. when using ctrl+C in terminal
process.on('SIGINT', () => {
  clearLine(0);
  printOnScreenCoördinate(0, 0, 'Received SIGINT: starting shutdown.');
  serverStop().catch((error) => console.log(error));
});

//e.g. when using ctrl+C in terminal
process.on('SIGTSTP', () => {
  clearLine(0);
  printOnScreenCoördinate(0, 0, '\rReceived SIGTSTP: starting shutdown.');
  serverStop().catch((error) => console.log(error));
});

//result of kill command in linux
process.on('SIGTERM', () => {
  clearLine(0);
  printOnScreenCoördinate(0, 0, 'Received SIGTERM: starting shutdown.');
  serverStop().catch((error) => console.log(error));
});

//result of lost connection
process.on('SIGHUP', () => {
  clearLine(0);
  printOnScreenCoördinate(0, 0, 'Received SIGHUP: starting shutdown.');
  serverStop().catch((error) => console.log(error));
});

//result of ctrl+break
process.on('SIGBREAK', () => {
  clearLine(0);
  printOnScreenCoördinate(0, 0, 'Received SIGBREAK: starting shutdown.');
  serverStop().catch((error) => console.log(error));
});

//shuts down server by adding all info to dB and closing process + websocket
async function serverStop() {
  //dB persistency
  await chatServer.onServerClose();
  //close the socket
  wsServer.close();
  //terminate the script
  process.exit(0);
}
