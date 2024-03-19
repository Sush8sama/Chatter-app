// @author Luna Mei Baeyens, Hanzhe Wang
// @date 2024-03-06
import * as readline from 'readline/promises';

import type { WebSocket } from 'ws';
import {
  clearScreen,
  hideCursor,
  printOnScreenCoördinate,
  showCursor,
  textWithBackgroundInColor,
} from './ui-commands.mjs';
import { handleOpenChannel } from './ui-channels.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { MessageLookup, MessageLookupResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import { getUserPrivateKey } from '../chat-client/chat-client.mjs';
import { decryptData } from '../help-functions/crypto/asymmetric-encryption.mjs';
import { createMenu, waitForUser, type Option, getCurrUserInput, resetUserInput } from './ui-utils.mjs';
// export function lookup(ws: WebSocket) {}

export async function lookup(channel: string | undefined, ws: WebSocket) {
  showCursor();
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });

  const timePrompt = await rl.question('Please give a time and date: ');
  rl.close();

  const timePromptSplit = timePrompt.split(' ');
  if (timePrompt === '' && channel !== undefined) {
    handleOpenChannel(channel, ws);
  } else if (!checkValidityLookup(timePromptSplit.length, timePromptSplit) && channel !== undefined) {
    clearScreen();
    void lookupRetry(channel, ws);
  } else if (channel !== undefined) {
    clearScreen();
    handleLookupCommand(timePromptSplit, ws, channel);
  }
}
export async function lookupRetry(channel: string | undefined, ws: WebSocket) {
  setCursorTopLeft();
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  console.log('Please enter a valid time and date. Use help for more info.');
  const timePrompt = await rl.question('Please give a time and date: ');
  rl.close();

  const timePromptSplit = timePrompt.split(' ');
  if (timePrompt === '' && channel !== undefined) {
    handleOpenChannel(channel, ws);
  } else if (!checkValidityLookup(timePromptSplit.length, timePromptSplit) && channel !== undefined) {
    clearScreen();
    void lookupRetry(channel, ws);
  } else if (channel !== undefined) {
    clearScreen();
    handleLookupCommand(timePromptSplit, ws, channel);
  }
}

// export async function lookupHelp() {} //TODO

function handleLookupCommand(timePromptSplit: Array<string>, ws: WebSocket, channel: string) {
  let time = '';

  if (timePromptSplit.length === 1 && timePromptSplit[0] !== undefined) {
    const today = new Date();
    const day = today.getDate();
    const month = today.getMonth() + 1;
    const year = today.getFullYear();

    time = `${day}-${month}-${year} ` + timePromptSplit[0];
  } else if (timePromptSplit.length === 2 && timePromptSplit[1] !== undefined) {
    time = timePromptSplit[1] + ' ' + timePromptSplit[0];
  }
  const MessageLookupobj: MessageLookup = MessageLookup.parse({
    time: time,
    channel: channel,
  });
  const messageLookupstr = JSON.stringify(MessageLookupobj, null);
  sendData(messageLookupstr, 'MessageLookup', ws);
}

export async function displayLookupMessages(parsed: MessageLookupResponse, ws: WebSocket) {
  console.log('\x1b[36m', '\rThe message closest to the given time:', '\x1b[0m');
  console.log(parsed.array[0] + '\n');
  console.log('\x1b[36m', '\rOther messages close to the given time:', '\x1b[0m');
  for (const str of parsed.array.slice(1)) {
    console.log(str);
  }
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });

  await rl.question('Press enter to go back to the channel\n');
  rl.close();
  handleOpenChannel(parsed.channel, ws);
}

function checkValidityLookup(paramsLength: number, params: string[]): boolean {
  if (paramsLength > 2 || paramsLength <= 0) {
    return false;
  } else {
    if (params[0] === undefined) throw new Error('Params are undefined');
    if (!isValidTime(params[0]) && !isValidTimeSec(params[0])) {
      return false;
    } else if (paramsLength === 2 && params[1] !== undefined) {
      if (!isValidDate(params[1])) {
        return false;
      } else {
        return true;
      }
    }
    return true;
  }
}

function isValidDate(dateString: string) {
  const regex = /^\d{2}-\d{2}-\d{4}$/;
  return regex.test(dateString);
}

function isValidTimeSec(dateString: string) {
  const regex = /^\d{2}:\d{2}:\d{2}$/;
  return regex.test(dateString);
}

function isValidTime(dateString: string) {
  const regex = /^\d{2}:\d{2}$/;
  return regex.test(dateString);
}
