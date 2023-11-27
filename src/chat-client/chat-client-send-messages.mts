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
import { getTime } from '../help-functions/messages/help-functions-messages.mjs';
import { requestFile, sendFile } from '../help-functions/file-sharing/file-sharing.mjs';

const db: Query = new Query(
  './database-files/database-clients-channels.json',
  './database-files/database-messages',
  '../database-files/database-shared-files',
);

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
      // TODO: get userId, current channelId (or target userId?) and ws as argument
      const userId = messageSplit[1];
      const channelId = messageSplit[2];
      const fileName = messageSplit[3];
      if (userId === undefined || channelId === undefined || fileName === undefined) {
        console.log('Usage: send_file <userId> <channelId> <fileName>');
        break;
      }
      sendFile(userId, channelId, fileName, ws);
      break;
    }
    case 'request_file': {
      const fileId = messageSplit[1];
      if (fileId === undefined) {
        console.log('Usage: request_file <fileId>');
        break;
      }
      requestFile(fileId, ws);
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

async function sendUserMessages() {
  while (!ws || ws.readyState === WebSocket.OPEN) {
    await sendUserMessage();
  }
}

export { sendUserMessages };
