import WebSocket from 'ws';
import { parseMessageFromServer, sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { printUserOpenChannel, sendUserMessages } from './chat-client-send-messages.mjs';
import { connect } from '../help-functions/login/login.mjs';
//const ws = new WebSocket('ws://127.0.0.1:8080/');

const ws = new WebSocket('wss://127.0.0.1:8080/', { rejectUnauthorized: false });
// const ws = new WebSocket('wss://52.146.146.132:8080/', { rejectUnauthorized: false });
let userOpenChannel: string | undefined;

ws.on('open', () => {
  loginScreen();
});

//e.g. when using ctrl+C in terminal
process.on('SIGINT', () => {
  console.log('\rReceived SIGINT: starting logout.');
  clientStop();
});

//result of kill command in linux
process.on('SIGTERM', () => {
  console.log('\rReceived SIGTERM: starting logout.');
  clientStop();
});

//result of lost connection
process.on('SIGHUP', () => {
  console.log('\rReceived SIGHUP: starting logout.');
  clientStop();
});

//e.g. when using ctrl+C in terminal
process.on('SIGTSTP', () => {
  console.log('\rReceived SIGTSTP: starting logout.');
  clientStop();
});

//result of ctrl+break
process.on('SIGBREAK', () => {
  console.log('\rReceived SIGBREAK: starting logout.');
  clientStop();
});

//shuts down server by adding all info to dB and closing process + websocket
function clientStop() {
  sendData(JSON.stringify(''), 'LogoutInfo', ws);
  process.exit(0);
}

export function enableMessaging() {
  sendUserMessages(ws)
    // .then(() => {
    //   process.exit();
    // })
    .catch((error) => {
      console.error('Error: ', error);
    });
}

export function loginScreen() {
  const p = connect(ws);
  void p.then(() => {
    console.log('');
  });
}

export function setUserOpenChannel(channel: string | undefined) {
  userOpenChannel = channel;
}

export function getUserOpenChannel(): string | undefined {
  return userOpenChannel;
}

ws.on('message', (data) => {
  parseMessageFromServer(data, ws);
});
