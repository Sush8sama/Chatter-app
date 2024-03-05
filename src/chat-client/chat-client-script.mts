import WebSocket from 'ws';
import { parseMessageFromServer } from '../help-functions/type-parsing/data-parser.mjs';
import { clientStop, getOption, loginScreen, setOption } from './chat-client.mjs';
import * as readline from 'readline/promises';

import { argv } from 'process';
import { startScreen } from '../chat-client-ui/ui-startscreen.mjs';
//const ws = new WebSocket('ws://127.0.0.1:8080/');

let address = 'wss://127.0.0.1:8080/';
if (argv.length > 2 && argv[2] === 'remote') address = 'wss://52.146.146.132:8080/';

const ws = new WebSocket(address, { rejectUnauthorized: false });

ws.on('open', () => {
  void getUserOption();
});

async function getUserOption() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  const currOption = await rl.question('\rChoose between typing or selecting commands (t/s): ');
  rl.close();
  setOption(currOption);
  if (getOption() === 't') {
    loginScreen(ws);
  } else if (getOption() === 's') {
    startScreen(ws);
  } else {
    await getUserOption();
  }
}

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
