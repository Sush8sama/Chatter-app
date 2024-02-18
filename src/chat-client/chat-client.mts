import WebSocket from 'ws';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { sendUserMessages } from './chat-client-send-messages.mjs';
import { connect } from '../help-functions/login/login.mjs';

let userOpenChannel: string | undefined;

export function setUserOpenChannel(channel: string | undefined) {
  userOpenChannel = channel;
}

export function getUserOpenChannel(): string | undefined {
  return userOpenChannel;
}

//shuts down server by adding all info to dB and closing process + websocket
export function clientStop(ws: WebSocket) {
  sendData(JSON.stringify(''), 'LogoutInfo', ws);
  process.exit(0);
}

export function enableMessaging(ws: WebSocket) {
  sendUserMessages(ws)
    .then(() => {
      process.exit();
    })
    .catch((error) => {
      console.error('Error: ', error);
    });
}

export function loginScreen(ws: WebSocket) {
  const p = connect(ws);
  void p.then(() => {
    console.log('');
  });
}
