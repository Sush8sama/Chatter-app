// @author Luna Mei Baeyens
// @date 2024-02-27

import * as readline from 'readline';
import type { WebSocket } from 'ws';
import { getCurrUserInput, waitForUser } from './ui-utils.mjs';
import {
  getBoldMessage,
  hideCursor,
  printOnScreenCoördinate,
  setCursorBottomLeft,
  showCursor,
  textWithBackgroundInColor,
} from './ui-commands.mjs';
import { printUserOpenChannel } from '../chat-client/chat-client-send-messages.mjs';
import { getPublicKeys, getUserOpenChannel, getUserPrivateKey, isEncryptedChannel } from '../chat-client/chat-client.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { ChannelInfoSchema, MessageInfo, MessageResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import * as os from 'os';
import { decryptData, encryptData } from '../help-functions/crypto/asymmetric-encryption.mjs';

let enterPressed = false;

export async function sendMessages(ws: WebSocket) {
  while (getUserOpenChannel() !== undefined) {
    enterPressed = false;
    showCursor();
    await sendNewUserMessages(ws);
  }
}

async function sendNewUserMessages(ws: WebSocket) {
  let currChoiceLR = 0;
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  while (!enterPressed) {
    let options = '|  Options  ';
    if (currChoiceLR === 1) {
      options = textWithBackgroundInColor(options, 'grey');
      hideCursor;
    } else if (currChoiceLR === 0) {
      showCursor;
    }
    printOnScreenCoördinate(process.stdout.columns - options.length, process.stdout.rows, options);
    printOnScreenCoördinate(0, process.stdout.rows, printUserOpenChannel() + getCurrUserInput());
    const newValues = await waitForUser(ws, rl, 'messages', currChoiceLR, 0, 1, 0, enterPressed);
    currChoiceLR = newValues[0];
    enterPressed = newValues[2];
  }
}

export function handleTypedMessage(message: string, ws: WebSocket) {
  if (message === 'close_channel' && getUserOpenChannel() !== undefined) {
    const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
      channelName: getUserOpenChannel(),
      channelID: getUserOpenChannel(),
      user: '',
      action: 'close',
    });
    sendData(JSON.stringify(channel), 'ChannelInfoSchema', ws);
  } else if (getUserOpenChannel() !== undefined) {
    let msg: string | [string, string][] = message;
    if (isEncryptedChannel()) {
      const inputData = Buffer.from(msg);
      const encrypted = new Map<string, string>();
      const publicKeys = getPublicKeys();
      for (const [userId, publicKey] of publicKeys) {
        const encryptedData = encryptData(publicKey, inputData);
        const encryptedMsg = encryptedData.toString('base64');
        encrypted.set(userId, encryptedMsg);
      }
      msg = Array.from(encrypted.entries());
    }
    const messageInfo: MessageInfo = MessageInfo.parse({
      M_id: 'message - ' + new Date(Date.now()).toUTCString() + new Date(Date.now()).getMilliseconds(),
      time: new Date(Date.now()).toUTCString(),
      sender: '',
      msg: msg,
      channel: getUserOpenChannel(),
      to: '',
      action: 'send',
    });
    sendData(JSON.stringify(messageInfo), 'MessageInfo', ws);
  }
}

export function displayMessages(parsed: MessageResponse) {
  let message = parsed.message;
  if (parsed.isEncrypted && message !== '') {
    // TODO: message should never be able to be empty
    const privateKey = getUserPrivateKey();
    if (privateKey !== undefined) {
      const messageData = Buffer.from(message, 'base64');
      const decryptedData = decryptData(privateKey, messageData);
      const decryptedMsg = decryptedData.toString('utf-8');
      message = decryptedMsg;
    } else {
      console.log('Error: no private key found.');
    }
  }
  if (getUserOpenChannel() === parsed.channel && (parsed.action === 'all' || parsed.action === 'open')) {
    console.log('\n');
  }
  if (getUserOpenChannel() === parsed.channel || parsed.action === 'open') {
    const messagePadding = process.stdout.columns - parsed.sender.length + 9;
    if ((os.platform() === 'darwin' || os.platform() === 'linux') && parsed.action === 'you') {
      console.log('');
    }
    if (parsed.action === 'you') {
      printOnScreenCoördinate(0, process.stdout.rows - 1, ' '.repeat(process.stdout.columns));
    }
    printOnScreenCoördinate(
      0,
      process.stdout.rows - (parsed.action === 'you' ? 2 : parsed.action === 'open' ? 1 : 3),
      '\r' +
        (parsed.action === 'you' ? '' : '\n') +
        getBoldMessage(parsed.sender) +
        ' ' +
        message.padEnd(messagePadding) +
        '\n' +
        (parsed.action === 'you' ? ' '.repeat(process.stdout.columns) : ''),
    );
    if (parsed.action === 'you' || parsed.action === 'open') {
      console.log('');
    }
    setCursorBottomLeft();
    process.stdout.write(printUserOpenChannel() + getCurrUserInput());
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
