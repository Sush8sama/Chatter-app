// @author Luna Mei Baeyens, Joran Dams
// @date 2023-11-13

import * as readline from 'readline';
import { WebSocket } from 'ws';
import { commandRegistry } from './user-commands.mjs';
import { getUserOpenChannel } from './chat-client.mjs';

/**
 * Reads the user input and sends it to handleUserMessage.
 */
async function sendUserMessage(ws: WebSocket): Promise<void> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: false,
    });
    rl.question(getUserOpenChannel(), (message) => {
      handleUserMessage(message, ws);
      resolve();
    });
  });
}

/**
 * Takes message and executes the given instruction and sends it to the server.
 * Takes message and client websocket as input.
 */
function handleUserMessage(message: string, ws: WebSocket) {
  const validCommandsOpenChannel: string[] = ['help', 'close_channel', 'send_file', 'download_file', 'logout'];
  const commandsThatRequireChannelId: string[] = ['send_file'];
  const validCommandsMain: string[] = [
    'create_channel',
    'create_user',
    'join',
    'leave',
    'send_private',
    'open_channel',
    'view_channels',
    'help',
    'login',
    'logout',
  ];
  const messageSplit: string[] = message.split(' ');
  if (messageSplit[0] !== undefined) {
    let command: string = '\x1b[1m' + messageSplit[0] + '\x1b[0m';
    let params: string[] = [];
    if (getUserOpenChannel() !== '> ') {
      if (validCommandsOpenChannel.indexOf(messageSplit[0]) === -1) {
        const channel = getUserOpenChannel().split(' ')[0];
        command = 'send';
        if (channel !== undefined) {
          params = [channel].concat(messageSplit);
        } else {
          params = messageSplit;
        }
      } else if (commandsThatRequireChannelId.indexOf(messageSplit[0]) !== -1) {
        const channel = getUserOpenChannel().split(' ')[0];
        command = messageSplit[0];
        if (channel !== undefined) {
          params = [channel].concat(messageSplit.slice(1));
        } else {
          params = messageSplit.slice(1);
        }
      } else {
        command = messageSplit[0];
        params = messageSplit.slice(1);
      }
    } else if (validCommandsMain.indexOf(messageSplit[0]) > -1) {
      command = messageSplit[0];
      params = messageSplit.slice(1);
    }
    const commandHandler = commandRegistry[command];
    if (commandHandler) {
      commandHandler.execute(params, ws);
    } else {
      console.log(`\n'${command}' is not a valid command. Type 'help' to see valid commands.\n`);
    }
  }
}

export async function sendUserMessages(ws: WebSocket) {
  while (!ws || ws.readyState === WebSocket.OPEN) {
    await sendUserMessage(ws);
  }
}
