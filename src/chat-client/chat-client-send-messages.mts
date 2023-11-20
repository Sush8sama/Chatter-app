// @author Luna Mei Baeyens, Joran Dams
// @date 2023-11-13

import * as readline from 'readline';
import ws from './chat-client.mjs';
import { WebSocket } from 'ws';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { ChannelInfoSchema, MessageInfo, LogoutInfo } from '../help-functions/type-parsing/protocol-types.mjs';
import { getTime } from '../help-functions/messages/help-functions-messages.mjs';
import { log } from 'console';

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
      const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
        channelName: messageSplit[1],
        channelID: messageSplit[1],
        user: messageSplit[2],
        action: 'join',
      });
      const channelString = JSON.stringify(channel, null);
      sendData(channelString, 'ChannelInfoSchema', ws);
      break;
    }
    case 'leave': {
      const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
        channelName: messageSplit[1],
        channelID: messageSplit[1],
        user: messageSplit[2],
        action: 'leave',
      });
      const channelString = JSON.stringify(channel, null);
      sendData(channelString, 'ChannelInfoSchema', ws);
      break;
    }
    case 'send': {
      const time = getTime();
      const message: MessageInfo = MessageInfo.parse({
        M_id: time,
        time: time,
        sender: messageSplit[1],
        to: messageSplit[2],
        msg: messageSplit.splice(4).join(' '),
        channel: messageSplit[3],
      });
      const messageString = JSON.stringify(message, null);
      sendData(messageString, 'MessageInfo', ws);
      break;
    }
    case 'send_file': {
      console.log('not yet implemented');
      break;
    }
    case 'logout': {
      const logout: LogoutInfo = LogoutInfo.parse({
        username: messageSplit[1],
      });
      const logoutString = JSON.stringify(logout, null);
      sendData(logoutString, 'LogoutInfo', ws);
      ws.close();
      break;
    }
    default:
      ws.send(message); //TODO zod parse
  }
}

async function sendUserMessages() {
  while (!ws || ws.readyState === WebSocket.OPEN) {
    await sendUserMessage();
  }
}

export { sendUserMessages };
