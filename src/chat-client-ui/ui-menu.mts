// @author Luna Mei Baeyens
// @date 2024-02-24

import type { WebSocket } from 'ws';
import { channels } from './ui-channels.mjs';
import { viewAllFriends } from './ui-friends.mjs';
import { type Option, createMenu } from './ui-utils.mjs';
import { clientStop } from '../chat-client/chat-client.mjs';
import { notifications } from './ui-notifications.mjs';
import { help } from './ui-help.mjs';

/**
 * general menu
 */
export function menu(ws: WebSocket) {
  const message = 'Welcome in the menu, please choose an option.';
  const options: Option[] = [
    { label: ' Channels ', action: () => channels(ws) },
    { label: ' Friends ', action: () => viewAllFriends(ws) },
    { label: ' Notifications ', action: () => notifications(ws) },
    { label: ' Help ', action: () => void help('', 'menu', ws) },
  ];
  const escape: Option = { label: ' Logout ', action: () => clientStop(ws) };

  void createMenu(message, options, escape, ws);
}
