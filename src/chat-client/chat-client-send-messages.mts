import * as readline from 'readline';
import ws from './chat-client.mjs';
import { WebSocket } from 'ws';
import type { ChannelInfo } from '../chat-channel/channels.mjs';
import * as z from 'zod';

export const ChannelInfoSchema = z.object({
  channelID: z.string().refine((channelID) => !channelID.includes('!')),
  email: z.string().refine((email) => !email.includes('!')),
  action: z.string().refine((action) => !action.includes('!')),
});
export type ChannelInfoSchema = z.infer<typeof ChannelInfoSchema>;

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
            const channel: ChannelInfo = ChannelInfoSchema.parse({
              email: messageSplit[2],
              channelID: messageSplit[1],
              action: 'join',
            });
            const channelString = JSON.stringify(channel, null);
            ws.send(channelString);
            break;
          }
          case 'leave': {
            const channel: ChannelInfo = ChannelInfoSchema.parse({
              email: messageSplit[2],
              channelID: messageSplit[1],
              action: 'leave',
            });
            const channelString = JSON.stringify(channel, null);
            ws.send(channelString);
            break;
          }
          case 'send_file': {
            console.log('not yet implemented');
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
