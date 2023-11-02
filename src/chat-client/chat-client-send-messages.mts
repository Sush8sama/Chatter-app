import * as readline from 'readline';
import { joinChannel } from '../chat-channel/channels.mjs';
import ws from './chat-client.mjs';
import { WebSocket } from 'ws';

interface ChannelJoin {
  email: string;
  channelID: string;
}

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
        if (messageSplit[0] === 'join') {
          const channel: ChannelJoin = { email: messageSplit[2]!, channelID: messageSplit[1]! };
          joinChannel(channel);
        }
        ws.send(message);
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
