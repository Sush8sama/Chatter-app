// @author Luna Mei Baeyens
// @date 2024-02-24

import type { WebSocket } from 'ws';
import { channels } from './ui-channels.mjs';
import { friends } from './ui-friends.mjs';
import { invites } from './ui-invites.mjs';
import { type Option, createMenu } from './ui-utils.mjs';
import { clientStop } from '../chat-client/chat-client.mjs';
import { notifications } from './ui-notifications.mjs';

/**
 * general menu
 */
export function menu(ws: WebSocket) {
  const message = 'Welcome in the menu, please choose an option.';
  const options: Option[] = [
    { label: ' Channels ', action: () => channels(ws) },
    { label: ' Friends ', action: () => friends(ws) },
    { label: ' Invites ', action: () => invites(ws) },
    { label: ' Notifications ', action: () => notifications(ws) },
  ];
  const escape: Option = { label: ' Logout ', action: () => clientStop(ws) };

  void createMenu(message, options, escape, ws);
}
