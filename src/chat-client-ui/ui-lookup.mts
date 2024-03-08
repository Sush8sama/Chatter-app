// @author Luna Mei Baeyens, Hanzhe Wang
// @date 2024-03-06
import * as readline from 'readline/promises';

import type { WebSocket } from 'ws';
import { clearScreen, showCursor } from './ui-commands.mjs';
import { handleOpenChannel } from './ui-channels.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { MessageLookup } from '../help-functions/type-parsing/protocol-types.mjs';
export function lookup(ws: WebSocket) {}

// export async function lookup(channel: string | undefined, ws: WebSocket) {
//   showCursor();

//   const rl = readline.createInterface({
//     input: process.stdin,
//     output: process.stdout,
//     terminal: true,
//   });

//   const timePrompt = await rl.question('Please give a time and date:');
//   const timePromptSplit = timePrompt.split(' ');
//   if (timePrompt === '' && channel !== undefined) {
//     handleOpenChannel(channel, ws);
//   } else if (!checkValidityLookup(timePromptSplit.length, timePromptSplit) && channel !== undefined) {
//     rl.close();
//     clearScreen();
//     void lookupRetry(channel, ws);
//   } else if (channel !== undefined) {
//     rl.close();
//     clearScreen();
//     handleLookupCommand(timePromptSplit, ws, channel);
//   }
// }
// export async function lookupRetry(channel: string | undefined, ws: WebSocket) {}

// // export async function lookupHelp() {} //TODO

// function handleLookupCommand(timePromptSplit: Array<string>, ws: WebSocket, channel: string) {
//   let time = '';

//   if (timePromptSplit.length === 1 && timePromptSplit[0] !== undefined) {
//     const today = new Date();
//     const day = today.getDate();
//     const month = today.getMonth() + 1;
//     const year = today.getFullYear();

//     time = `${day}-${month}-${year} ` + timePromptSplit[0];
//   } else if (timePromptSplit.length === 2 && timePromptSplit[1] !== undefined) {
//     time = timePromptSplit[1] + ' ' + timePromptSplit[0];
//   }
//   const MessageLookupobj: MessageLookup = MessageLookup.parse({
//     time: time,
//     channel: channel,
//   });
//   const messageLookupstr = JSON.stringify(MessageLookupobj, null);
//   sendData(messageLookupstr, 'MessageLookup', ws);
// }

// function checkValidityLookup(paramsLength: number, params: string[]): boolean {
//   if (paramsLength > 2 || paramsLength <= 0) {
//     return false;
//   } else {
//     if (params[0] === undefined) throw new Error('Params are undefined');
//     if (!isValidTime(params[0]) && !isValidTimeSec(params[0])) {
//       return false;
//     } else if (paramsLength === 2 && params[1] !== undefined) {
//       if (!isValidDate(params[1])) {
//         return false;
//       } else {
//         return true;
//       }
//     }
//     return true;
//   }
// }

// function isValidDate(dateString: string) {
//   const regex = /^\d{2}-\d{2}-\d{4}$/;
//   return regex.test(dateString);
// }

// function isValidTimeSec(dateString: string) {
//   const regex = /^\d{2}:\d{2}:\d{2}$/;
//   return regex.test(dateString);
// }

// function isValidTime(dateString: string) {
//   const regex = /^\d{2}:\d{2}$/;
//   return regex.test(dateString);
// }
