import * as readline from 'readline';
import { joinChannel, leaveChannel } from '../chat-channel/channels.mjs';
import ws from './chat-client.mjs';
import { WebSocket } from 'ws';
import type { ChannelInfo } from '../chat-channel/channels.mjs';

function sendUserMessage(): Promise<void> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: false,
    });
    rl.question('', (message) => {
      if (message === 'logout') {
        ws.close();
        resolve();
      } else {
        const messageSplit: string[] = message.split(' ');
        switch (messageSplit[0]) {
          case 'join': {
            const channel: ChannelInfo = { email: messageSplit[2]!, channelID: messageSplit[1]! };
            joinChannel(channel);
            break;
          }
          case 'leave': {
            const channel: ChannelInfo = { email: messageSplit[2]!, channelID: messageSplit[1]! };
            leaveChannel(channel);
            break;
          }
          default:
            ws.send(message);
        }
        resolve();
      }
    });
  });
}

async function sendUserMessages() {
  while (!ws || ws.readyState === WebSocket.OPEN) {
    await sendUserMessage();
  }
}

export { sendUserMessages };
