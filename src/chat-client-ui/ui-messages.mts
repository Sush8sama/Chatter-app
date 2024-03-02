// @author Luna Mei Baeyens
// @date 2024-02-27

import * as readline from 'readline';
import type { WebSocket } from 'ws';
import { getCurrUserInput, waitForUser } from './ui-utils.mjs';
import { getBoldMessage, printOnScreenCoördinate, setCursorBottomLeft } from './ui-commands.mjs';
import { printUserOpenChannel } from '../chat-client/chat-client-send-messages.mjs';
import { getUserOpenChannel } from '../chat-client/chat-client.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { ChannelInfoSchema, MessageInfo, MessageResponse } from '../help-functions/type-parsing/protocol-types.mjs';

let enterPressed = false;

export async function sendMessages(ws: WebSocket) {
  while (getUserOpenChannel() !== undefined) {
    enterPressed = false;
    // process.stdout.write(printUserOpenChannel());
    await sendNewUserMessages(ws);
  }
}

async function sendNewUserMessages(ws: WebSocket) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  while (!enterPressed) {
    const newValues = await waitForUser(ws, rl, 'messages', 0, 0, 0, 0, enterPressed);
    enterPressed = newValues[2];
  }
}

export function handleTypedMessage(message: string, ws: WebSocket) {
  if (message === 'close_channel') {
    const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
      channelName: getUserOpenChannel(),
      channelID: getUserOpenChannel(),
      user: '',
      action: 'close',
    });
    sendData(JSON.stringify(channel), 'ChannelInfoSchema', ws);
  } else if (getUserOpenChannel() !== undefined) {
    const messageInfo: MessageInfo = MessageInfo.parse({
      M_id: 'message - ' + new Date(Date.now()).toUTCString() + new Date(Date.now()).getMilliseconds(),
      time: new Date(Date.now()).toUTCString(),
      sender: '',
      msg: message,
      channel: getUserOpenChannel(),
      to: '',
      action: 'send',
    });
    sendData(JSON.stringify(messageInfo), 'MessageInfo', ws);
  }
}

export function displayMessages(parsed: MessageResponse) {
  setCursorBottomLeft();
  if (parsed.action === 'all') {
    if (parsed.channel === getUserOpenChannel()) {
      printOnScreenCoördinate(0, process.stdout.rows, ' '.repeat(process.stdout.columns));
      printOnScreenCoördinate(0, process.stdout.rows - 1, '\n' + getBoldMessage(parsed.sender) + ' ' + parsed.message);
      console.log('\n');
      setCursorBottomLeft();
      process.stdout.write(printUserOpenChannel() + getCurrUserInput());
      // process.stdout.write('\r' + getBoldMessage(parsed.sender) + ' ' + parsed.message + '\n');
    } // else {
    //   console.log(`\rYou have a new message in channel ${getBoldMessage(parsed.channel)}.`);
    // }
    //process.stdout.write(printUserOpenChannel());
  } else if (parsed.action === 'you') {
    if (parsed.channel === getUserOpenChannel()) {
      const padding = ' '.repeat(Math.max(0, printUserOpenChannel().length - parsed.sender.length + 10));
      printOnScreenCoördinate(0, process.stdout.rows, ' '.repeat(process.stdout.columns));
      printOnScreenCoördinate(
        0,
        process.stdout.rows - 1,
        '\r' + getBoldMessage(parsed.sender) + ' ' + parsed.message + padding,
      );
      console.log('\r\n');
      // process.stdout.write('\r' + getBoldMessage(parsed.sender) + ' ' + parsed.message + '\n');
    } // else {
    //   console.log(`\rYou have a new message in channel ${getBoldMessage(parsed.channel)}.`);
    // }
    process.stdout.write(printUserOpenChannel());
  } else if (parsed.action === 'open') {
    console.log('\r', getBoldMessage(parsed.sender), parsed.message);
    console.log('');
    process.stdout.write(printUserOpenChannel());
  }
}

//   let message = '';
//   while (message !== 'close_channel') {
//     const rl = readline.createInterface({
//       input: process.stdin,
//       output: process.stdout,
//       terminal: true,
//     });
//     setCursorBottomLeft();
//     //message = await rl.question(printUserOpenChannel());
//     rl.close();
//     if (message !== 'close_channel') {
//       const messageInfo: MessageInfo = MessageInfo.parse({
//         M_id: 'message - ' + new Date(Date.now()).toUTCString() + new Date(Date.now()).getMilliseconds(),
//         time: new Date(Date.now()).toUTCString(),
//         sender: '',
//         msg: message,
//         channel: getUserOpenChannel(),
//         to: '',
//         action: 'send',
//       });
//       sendData(JSON.stringify(messageInfo), 'MessageInfo', ws);
//     }
//   }
//   const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
//     channelName: getUserOpenChannel(),
//     channelID: getUserOpenChannel(),
//     user: '',
//     action: 'close',
//   });
//   sendData(JSON.stringify(channel), 'ChannelInfoSchema', ws);
// }
