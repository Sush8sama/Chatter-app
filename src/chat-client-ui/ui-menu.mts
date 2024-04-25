// @author Luna Mei Baeyens
// @date 2024-02-24

import type { WebSocket } from 'ws';
import { channels } from './ui-channels.mjs';
import { viewAllFriends } from './ui-friends.mjs';
import { type Option, createMenu, setCurrentPage, possiblePages } from './ui-utils.mjs';
import { notifications } from './ui-notifications.mjs';
import { help } from './ui-help.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { LogoutInfo } from '../help-functions/type-parsing/protocol-types.mjs';
import { startScreen } from './ui-startscreen.mjs';

/**
 * general menu
 */
export function menu(ws: WebSocket) {
  setCurrentPage(possiblePages.MENU);
  const message = 'Welcome in the menu, please choose an option.';
  const options: Option[] = [
    { label: ' Channels ', action: () => channels(ws) },
    { label: ' Friends ', action: () => viewAllFriends(ws) },
    { label: ' Notifications ', action: () => notifications(ws) },
    { label: ' Help ', action: () => void help('', 'menu', ws) },
  ];
  const escape: Option = { label: ' Logout ', action: () => logout(ws) };

  void createMenu(message, options, escape, ws);
}

function logout(ws: WebSocket) {
  const logoutInfo: LogoutInfo = LogoutInfo.parse('');
  sendData(JSON.stringify(logoutInfo), 'LogoutInfo', ws);
  startScreen(ws);
}
