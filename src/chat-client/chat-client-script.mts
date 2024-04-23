import WebSocket from 'ws';
import { parseMessageFromServer } from '../help-functions/type-parsing/data-parser.mjs';
import { clientStop } from './chat-client.mjs';
import { argv } from 'process';
import { clearLine, printOnScreenCoördinate } from '../chat-client-ui/ui-commands.mjs';
import { startScreen } from '../chat-client-ui/ui-startscreen.mjs';
//const ws = new WebSocket('ws://127.0.0.1:8080/');

let address = 'wss://127.0.0.1:8080/';
if (argv.length > 2 && argv[2] === 'remote') address = 'wss://130.61.242.225:8080/';

const ws = new WebSocket(address, { rejectUnauthorized: false });

ws.on('open', () => {
  void startScreen(ws);
});

ws.on('message', (data) => {
  parseMessageFromServer(data, ws);
});

//e.g. when using ctrl+C in terminal
process.on('SIGINT', () => {
  clearLine(process.stdout.rows);
  printOnScreenCoördinate(0, process.stdout.rows, '\r\x1b[?25hReceived SIGINT: starting logout.');
  clientStop(ws);
});

//result of kill command in linux
process.on('SIGTERM', () => {
  clearLine(process.stdout.rows);
  printOnScreenCoördinate(0, process.stdout.rows, '\r\x1b[?25hReceived SIGTERM: starting logout.');
  clientStop(ws);
});

//result of lost connection
process.on('SIGHUP', () => {
  clearLine(process.stdout.rows);
  printOnScreenCoördinate(0, process.stdout.rows, '\r\x1b[?25hReceived SIGHUP: starting logout.');
  clientStop(ws);
});

//e.g. when using ctrl+C in terminal
process.on('SIGTSTP', () => {
  clearLine(process.stdout.rows);
  printOnScreenCoördinate(0, process.stdout.rows, '\r\x1b[?25hReceived SIGTSTP: starting logout.');
  clientStop(ws);
});

//result of ctrl+break
process.on('SIGBREAK', () => {
  clearLine(process.stdout.rows);
  printOnScreenCoördinate(0, process.stdout.rows, '\r\x1b[?25hReceived SIGBREAK: starting logout.');
  clientStop(ws);
});
