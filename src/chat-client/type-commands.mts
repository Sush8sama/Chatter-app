// @author Luna Mei Baeyens, Joran Dams
// @date 2024-02-21

import { WebSocket } from 'ws';
import { getUserOpenChannel } from './chat-client.mjs';
import { commandRegistry } from './user-commands.mjs';
import { printOnScreenCoördinate } from '../chat-client-ui/ui-commands.mjs';

/**
 * Takes message and executes the given instruction and sends it to the server.
 * Takes message and client websocket as input.
 */
export function handleTypedUserMessage(message: string, ws: WebSocket) {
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
      printOnScreenCoördinate(
        0,
        process.stdout.rows,
        `\n'${command}' is not a valid command. Type 'help' to see valid commands.\n`,
      );
    }
  }
}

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
  'create_encrypted_channel',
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
