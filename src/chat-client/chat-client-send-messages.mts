// @author Luna Mei Baeyens, Joran Dams
// @date 2023-11-13

import * as readline from 'readline';
import ws from './chat-client.mjs';
import { WebSocket } from 'ws';
import type { ChannelInfo } from '../chat-channel/channels.mjs';
import * as z from 'zod';

export const ChannelInfoSchema = z.object({
  channelName: z.string().refine((channelName) => !channelName.includes('!')),
  channelID: z.string().refine((channelID) => !channelID.includes('!')),
  user: z.string().refine((user) => !user.includes('!')),
  action: z.string().refine((action) => !action.includes('!')),
});
export type ChannelInfoSchema = z.infer<typeof ChannelInfoSchema>;

/*
Reads the user input.
*/
function sendUserMessage(): Promise<void> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: false,
    });
    rl.question('', (message) => {
      handleUserMessage(message);
      resolve();
    });
  });
}

/*
Takes message and acts according to the given instruction and sends it to the server.
*/
function handleUserMessage(message: string) {
  const messageSplit: string[] = message.split(' ');
  switch (messageSplit[0]) {
    case 'join': {
      const channel: ChannelInfo = ChannelInfoSchema.parse({
        channelName: messageSplit[1],
        channelID: messageSplit[1],
        user: messageSplit[2],
        action: 'join',
      });
      const channelString = JSON.stringify(channel, null);
      ws.send(channelString);
      break;
    }
    case 'leave': {
      const channel: ChannelInfo = ChannelInfoSchema.parse({
        channelName: messageSplit[1],
        channelID: messageSplit[1],
        user: messageSplit[2],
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
    case 'logout': {
      ws.close();
      break;
    }
    default:
      ws.send(message);
  }
}

async function sendUserMessages() {
  while (!ws || ws.readyState === WebSocket.OPEN) {
    await sendUserMessage();
  }
}

export { sendUserMessages };
