import WebSocket from 'ws';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { connect } from '../help-functions/login/login.mjs';
import { clearScreen, setCursorTopLeft, showCursor } from '../help-functions/user-interface/ui-commands.mjs';
import { menu } from '../help-functions/user-interface/ui-menu.mjs';

// import { sendUserMessages } from './chat-client-send-messages.mjs';
let userOpenChannel: string | undefined;

export function setUserOpenChannel(channel: string | undefined) {
  userOpenChannel = channel;
}

export function getUserOpenChannel(): string | undefined {
  return userOpenChannel;
}

//shuts down server by adding all info to dB and closing process + websocket
export function clientStop(ws: WebSocket) {
  clearScreen();
  setCursorTopLeft();
  showCursor();
  sendData(JSON.stringify(''), 'LogoutInfo', ws);
  process.exit(0);
}

export function enableMessaging(ws: WebSocket) {
  // showCursor();
  // void sendUserMessages(ws);
  void menu(ws);
}

export function loginScreen(ws: WebSocket) {
  const p = connect(ws);
  void p.then(() => {
    console.log('');
  });
}
