// @author Luna Mei Baeyens, Joran Dams
// @date 2023-11-13

import * as readline from 'readline';
import ws from './chat-client.mjs';
import { WebSocket } from 'ws';
import { Query } from '../database/queries.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import type { ChannelInfoSchema } from '../help-functions/type-parsing/protocol-types.mjs';
import { ChannelInfoSchema as CIS } from '../help-functions/type-parsing/protocol-types.mjs';
import { MessageInfo } from '../help-functions/type-parsing/protocol-types.mjs';

const db: Query = new Query('./database-files/database-clients-channels.json', './database-files/database-messages');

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
      const channel: ChannelInfoSchema = CIS.parse({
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
      const channel: ChannelInfoSchema = CIS.parse({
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
        msg: messageSplit.splice(3).join(' '),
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
      clientLogout(messageSplit[1]!); //TODO:  remove '!'
      break;
    }
    default:
      ws.send(message); //TODO zod parse
  }
}

function clientLogout(user: string) {
  const currUser = db.getUser(user);
  if (currUser !== undefined) {
    currUser.last_seen = getTime();
    db.updateUser(currUser);
  }
  ws.close();
}

export function getTime(): string {
  const currTime: string = new Date().getHours().toString() + ':' + new Date().getMinutes().toString();
  const currDate: string =
    new Date().getDate().toString() +
    '-' +
    (new Date().getMonth() + 1).toString() +
    '-' +
    new Date().getFullYear().toString();
  const result: string = currDate + ' ' + currTime;
  return result;
}

async function sendUserMessages() {
  while (!ws || ws.readyState === WebSocket.OPEN) {
    await sendUserMessage();
  }
}

export { sendUserMessages };
