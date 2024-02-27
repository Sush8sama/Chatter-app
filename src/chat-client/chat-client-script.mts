import WebSocket from 'ws';
import { parseMessageFromServer } from '../help-functions/type-parsing/data-parser.mjs';
import { clientStop, loginScreen } from './chat-client.mjs';
import * as readline from 'readline';

import { argv } from 'process';
import { startScreen } from '../help-functions/user-interface/ui-startscreen.mjs';
//const ws = new WebSocket('ws://127.0.0.1:8080/');

let address = 'wss://127.0.0.1:8080/';
if (argv.length > 2 && argv[2] === 'remote') address = 'wss://52.146.146.132:8080/';

const ws = new WebSocket(address, { rejectUnauthorized: false });

ws.on('open', () => {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  rl.question('Choose between typing or selecting commands (t/s): ', (option) => {
    if (option === 't') {
      rl.close();
      loginScreen(ws);
    } else if (option === 's') {
      rl.close();
      void startScreen(ws);
    }
  });
  // loginScreen(ws);
});

ws.on('message', (data) => {
  parseMessageFromServer(data, ws);
});

//e.g. when using ctrl+C in terminal
process.on('SIGINT', () => {
  console.log('\r\x1b[?25hReceived SIGINT: starting logout.');
  clientStop(ws);
});

//result of kill command in linux
process.on('SIGTERM', () => {
  console.log('\r\x1b[?25hReceived SIGTERM: starting logout.');
  clientStop(ws);
});

//result of lost connection
process.on('SIGHUP', () => {
  console.log('\r\x1b[?25hReceived SIGHUP: starting logout.');
  clientStop(ws);
});

//e.g. when using ctrl+C in terminal
process.on('SIGTSTP', () => {
  console.log('\r\x1b[?25hReceived SIGTSTP: starting logout.');
  clientStop(ws);
});

//result of ctrl+break
process.on('SIGBREAK', () => {
  console.log('\r\x1b[?25hReceived SIGBREAK: starting logout.');
  clientStop(ws);
});
