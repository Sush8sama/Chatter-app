import WebSocket from 'ws';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { connect } from '../help-functions/login/login.mjs';
import { clearScreen, setCursorTopLeft, showCursor } from '../chat-client-ui/ui-commands.mjs';
import { menu } from '../chat-client-ui/ui-menu.mjs';
import { sendUserMessages } from './chat-client-send-messages.mjs';

// import { sendUserMessages } from './chat-client-send-messages.mjs';
let userOpenChannel: string | undefined;
let option: string;

export function setUserOpenChannel(channel: string | undefined) {
  userOpenChannel = channel;
}

export function getUserOpenChannel(): string | undefined {
  return userOpenChannel;
}

export function setOption(newOption: string) {
  option = newOption;
}
export function getOption(): string {
  return option;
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
  if (getOption() === 't') {
    showCursor();
    void sendUserMessages(ws);
  } else if (getOption() === 's') {
    menu(ws);
  }
}

export function loginScreen(ws: WebSocket) {
  const p = connect(ws);
  void p.then(() => {
    console.log('');
  });
}
