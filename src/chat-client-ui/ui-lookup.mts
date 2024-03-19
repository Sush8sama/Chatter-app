// @author Luna Mei Baeyens, Hanzhe Wang
// @date 2024-03-06
import * as readline from 'readline/promises';

import type { WebSocket } from 'ws';
import {
  clearScreen,
  hideCursor,
  printOnScreenCoördinate,
  setCursorTopLeft,
  showCursor,
  textWithBackgroundInColor,
} from './ui-commands.mjs';
import { handleOpenChannel } from './ui-channels.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { MessageLookup, MessageLookupResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import { getUserOpenChannel, getUserPrivateKey } from '../chat-client/chat-client.mjs';
import { decryptData } from '../help-functions/crypto/asymmetric-encryption.mjs';
import { createMenu, waitForUser, type Option, getCurrUserInput, resetUserInput } from './ui-utils.mjs';
import { clear } from 'console';
// export function lookup(ws: WebSocket) {}

/**
 * lookup ui implementation.
 */

export async function lookup(channel: string | undefined, ws: WebSocket, retry: boolean) {
  showCursor();
  let currChoiceLR = 0;
  let enterPressed = false;
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  let timePrompt = '';

  while (!enterPressed) {
    clearScreen();
    showLookupScreen(currChoiceLR, retry);
    const newValues = await waitForUser(ws, rl, 'lookup', currChoiceLR, 0, 1, 0, enterPressed);
    enterPressed = newValues[2];
    currChoiceLR = newValues[0];
  }
  timePrompt = getCurrUserInput();
  resetUserInput();
  rl.close();

  const timePromptSplit = timePrompt.split(' ');
  if (currChoiceLR === 1 && channel !== undefined) {
    helpInterface(channel, ws);
  } else if (timePrompt === '' && channel !== undefined) {
    handleOpenChannel(channel, ws);
  } else if (!checkValidityLookup(timePromptSplit.length, timePromptSplit) && channel !== undefined) {
    clearScreen();
    void lookup(channel, ws, true);
  } else if (channel !== undefined) {
    clearScreen();
    handleLookupCommand(timePromptSplit, ws, channel);
  }
}

/**
 * client side command handler to get the data ready to be send.
 */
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

/**
 * final display of the lookup function.
 */
export async function displayLookupMessages(parsed: MessageLookupResponse, ws: WebSocket) {
  if (parsed.encripted) {
    const decryptArray = [];
    for (const str of parsed.array) {
      const strSplit = str.split(' GMT > ');
      if (strSplit[1] !== undefined) {
        const privateKey = getUserPrivateKey();
        if (privateKey !== undefined) {
          const messageData = Buffer.from(strSplit[1], 'base64');
          const decryptedData = decryptData(privateKey, messageData);
          const decryptedMsg = decryptedData.toString('utf-8');
          decryptArray.push(strSplit[0] + ' GMT > ' + decryptedMsg);
        }
      }
    }
    parsed.array = decryptArray;
  }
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

/**
 * uses the seplling checks to check wether or not the input is valid.
 */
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

/**
 * these three functions are spelling checks for the input format.
 */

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

/**
 * display of the lookup function.
 */

function showLookupScreen(currChoiceLR: number, retry: boolean) {
  let help = '  Help  ';

  const length = help.length;
  if (currChoiceLR === 1) {
    help = textWithBackgroundInColor(help, 'grey');
    hideCursor();
  } else {
    showCursor();
  }

  if (!retry) {
    clearScreen();
    printOnScreenCoördinate(0, 0, ' '.repeat(process.stdout.columns));
    printOnScreenCoördinate(process.stdout.columns - length - 2, 0, '| ' + help);
    printOnScreenCoördinate(0, 0, 'Please give a time and date: ' + getCurrUserInput());
  } else {
    clearScreen();
    printOnScreenCoördinate(0, 2, ' '.repeat(process.stdout.columns));
    printOnScreenCoördinate(0, 0, 'Please use the correct format! refer help if needed ==> ');

    printOnScreenCoördinate(process.stdout.columns - length - 2, 0, '| ' + help);
    printOnScreenCoördinate(0, 2, 'Please give a time and date in the: ' + getCurrUserInput());
  }
}

/**
 * This is the helpInterface for the lookup function
 */
function helpInterface(channel: string, ws: WebSocket) {
  const message =
    'The input format should be: "hh:mm:ss dd:mm:yyyy" with the seconds parameter optional. If no date is given the current date will be chosen.';
  const options: Option[] = [{ label: 'Back', action: () => void lookup(channel, ws, false) }];
  const escape: Option = { label: 'Exit', action: () => void handleOpenChannel(channel, ws) };
  void createMenu(message, options, escape, ws);
}
