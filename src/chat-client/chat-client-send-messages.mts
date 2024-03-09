// @author Luna Mei Baeyens, Joran Dams
// @date 2023-11-13

import * as readline from 'readline';
import { WebSocket } from 'ws';
import { getUserOpenChannel } from './chat-client.mjs';
import { handleTypedUserMessage } from './type-commands.mjs';
import { setCursorBottomLeft } from '../chat-client-ui/ui-commands.mjs';

// let userInput = '';

// readline.emitKeypressEvents(process.stdin);
// readline.Interface.setMaxListeners(10000);

// process.stdin.on('keypress', (ch, key: readline.Key) => {
//   if (key.ctrl) {
//     return;
//   } else if (key.sequence === '\r') {
//     userInput = '';
//   } else if (key.sequence === '\x7F') {
//     userInput = userInput.slice(0, -1);
//   } else if (key.sequence !== undefined) {
//     userInput += key.sequence;
//   }
// });

async function sendUserMessage(ws: WebSocket): Promise<void> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    setCursorBottomLeft();
    rl.question(printUserOpenChannel(), (message) => {
      if (message !== '') {
        rl.close();
        handleTypedUserMessage(message, ws);
      }
      resolve();
    });
  });
}

export function printUserOpenChannel(): string {
  const open_channel = getUserOpenChannel();
  if (open_channel !== undefined) {
    if (open_channel.length > 20) {
      return '> ';
    } else {
      return open_channel + ' > ';
    }
  } else {
    return '> ';
  }
}

export async function sendUserMessages(ws: WebSocket) {
  while (!ws || ws.readyState === WebSocket.OPEN) {
    await sendUserMessage(ws);
  }
}
