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
    rl.question(printUserOpenChannel(), (message) => {
      handleUserMessage(message, ws);
      resolve();
      rl.close();
    });
  });
}

/**
 * Takes message and executes the given instruction and sends it to the server.
 * Takes message and client websocket as input.
 *
 * To add new command:
 *    1)  Where to use (main/open channel)? -> add command in list of validCommandsOpenChannel and/or validCommandsMain
 *    2)  In user-commands: make a new class per command (more info there)
 *
 * TODO: in open channel, '/' before a command, otherwise a message?
 */
function handleUserMessage(message: string, ws: WebSocket) {
  const validCommandsOpenChannel: string[] = [
    'help',
    'close_channel',
    'send_file',
    'download_file',
    'logout',
    'send_private',
    'view_users',
    'lookup',
    'add_friend',
    'accept_friend',
    'remove_friend',
    'view_friends',
    'view_requests',
    'view_invites',
    'invite',
    'accept_invite',
  ];
  const validCommandsMain: string[] = [
    'create_channel',
    'create_user',
    'join',
    'leave',
    'open_channel',
    'view_channels',
    'help',
    'login',
    'logout',
    'add_friend',
    'accept_friend',
    'remove_friend',
    'view_friends',
    'view_requests',
    'view_invites',
    'accept_invite',
  ];
  const messageSplit: string[] = message.split(' ');
  if (messageSplit[0] !== undefined) {
    let command: string = '\x1b[1m' + messageSplit[0] + '\x1b[0m';
    let params: string[] = [];
    if (getUserOpenChannel() !== undefined) {
      if (validCommandsOpenChannel.indexOf(messageSplit[0]) === -1) {
        const channel = getUserOpenChannel();
        command = 'send';
        process.stdout.write('\x1b[1A\x1b[2K');
        params = channel !== undefined ? [channel, ...messageSplit] : messageSplit;
      } else {
        if (messageSplit[0] === 'send_private') {
          process.stdout.write('\x1b[1A\x1b[2K');
        }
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

/**
 * Prints in cmdline '> ' so that it is visually clearer for user that input is needed.
 */
export function printUserOpenChannel(): string {
  if (getUserOpenChannel() === undefined) return '> ';
  return getUserOpenChannel() + ' > ';
}

export async function sendUserMessages(ws: WebSocket) {
  while (!ws || ws.readyState === WebSocket.OPEN) {
    await sendUserMessage(ws);
  }
}
