import WebSocket from 'ws';
import { parseMessageFromServer } from '../help-functions/type-parsing/data-parser.mjs';
import { clientStop, loginScreen } from './chat-client.mjs';

import { argv } from 'process';
//const ws = new WebSocket('ws://127.0.0.1:8080/');

let address = 'wss://127.0.0.1:8080/';
if (argv.length > 2 && argv[2] === 'remote') address = 'wss://52.146.146.132:8080/';

const ws = new WebSocket(address, { rejectUnauthorized: false });

ws.on('open', () => {
  loginScreen(ws);
});

ws.on('message', (data) => {
  parseMessageFromServer(data, ws);
});

//e.g. when using ctrl+C in terminal
process.on('SIGINT', () => {
  console.log('\rReceived SIGINT: starting logout.');
  clientStop(ws);
});

//result of kill command in linux
process.on('SIGTERM', () => {
  console.log('\rReceived SIGTERM: starting logout.');
  clientStop(ws);
});

//result of lost connection
process.on('SIGHUP', () => {
  console.log('\rReceived SIGHUP: starting logout.');
  clientStop(ws);
});

//e.g. when using ctrl+C in terminal
process.on('SIGTSTP', () => {
  console.log('\rReceived SIGTSTP: starting logout.');
  clientStop(ws);
});

//result of ctrl+break
process.on('SIGBREAK', () => {
  console.log('\rReceived SIGBREAK: starting logout.');
  clientStop(ws);
});
