// @author Luna Mei Baeyens
// @date 2024-03-06

import type { WebSocket } from 'ws';
import { createList, getCurrUserInput, type Option, type OptionList } from './ui-utils.mjs';
import { menu } from './ui-menu.mjs';
import { printUserOpenChannel } from '../chat-client/chat-client-send-messages.mjs';
import { getUserOpenChannel } from '../chat-client/chat-client.mjs';
import { clearScreen, printOnScreenCoördinate, setCursorBottomLeft, setCursorTopLeft } from './ui-commands.mjs';
import {
  FriendResponse,
  type ChannelResponse,
  InviteResponse,
  type MessageResponse,
} from '../help-functions/type-parsing/protocol-types.mjs';
import { viewAllInvites } from './ui-invites.mjs';
import { channels, handleOpenChannel } from './ui-channels.mjs';
import { friends } from './ui-friends.mjs';

export interface Notification {
  message: string;
  function: () => void;
  number: number;
}
let currNotifications: Notification[] = [];

/**
 * notification center
 */
export function notifications(ws: WebSocket) {
  let message: string;
  if (currNotifications.length === 0) {
    message = 'You have no new notifications.';
  } else {
    message = 'Here are your current notifications:';
  }
  const options: OptionList[] = [
    { label: ' Remove ', action: (notification: string) => removeNotification(notification, ws) },
    { label: ' View ', action: (notification: string) => handleNotification(notification) },
  ];
  const escape: Option = { label: 'Back to menu', action: () => menu(ws) };
  clearScreen();
  void createList(
    message,
    currNotifications.map((notification) => notification.message),
    options,
    escape,
    ws,
  );
}

/**
 * removes selected notification
 */
function removeNotification(chosenItem: string, ws: WebSocket) {
  currNotifications = currNotifications.filter((notification) => notification.message !== chosenItem);
  notifications(ws);
}

/**
 * opens notification and removes it from current notifications
 */
function handleNotification(chosenItem: string) {
  const currNotification = currNotifications.filter((notification) => (notification.message = chosenItem));
  if (currNotification[0] !== undefined) {
    currNotifications = currNotifications.filter((notification) => notification.message !== chosenItem);
    currNotification[0].function();
  }
}

/**
 * displays notifications depending on user in open channel or not and adds it to the notifications if necessary
 */
export function displayNotification(
  response: FriendResponse | InviteResponse | MessageResponse | ChannelResponse,
  ws: WebSocket,
) {
  if (getUserOpenChannel() !== undefined) {
    console.log('\n');
    printOnScreenCoördinate(
      0,
      process.stdout.rows - 3,
      '\r' + '\n' + response.message.padEnd(process.stdout.columns) + '\n',
    );
    const options = '|   Options  ';
    printOnScreenCoördinate(process.stdout.columns - options.length, process.stdout.rows, options);
    setCursorBottomLeft();
    process.stdout.write(printUserOpenChannel() + getCurrUserInput());
  } else if (getUserOpenChannel() === undefined) {
    setCursorTopLeft();
    console.log(`You have a new notification.`.padEnd(process.stdout.columns));
    let currNotification: Notification = {
      message: response.message,
      function: () => menu(ws),
      number: 0,
    };
    switch (response.goal) {
      case 'inviteResponse': {
        currNotification.function = () => viewAllInvites(ws);
        currNotifications.push(currNotification);
        break;
      }
      case 'friendResponse': {
        currNotification.function = () => friends(ws);
        currNotifications.push(currNotification);
        break;
      }
      case 'allUsers': {
        currNotification.function = () => channels(ws);
        currNotifications.push(currNotification);
        break;
      }
      case 'message': {
        const currNumber = currNotifications.filter((option) => option.message.endsWith(response.message + '.'));
        if (currNumber.length === 0) {
          const number = 1;
          currNotification = {
            message: `You have ${number} new message(s) in channel ${response.message}.`,
            function: () => handleOpenChannel(response.message, ws),
            number: number,
          };
          currNotifications.push(currNotification);
        } else {
          const foundNotification = currNotifications.find((notif) => notif.message.endsWith(response.message + '.'));
          if (foundNotification !== undefined) {
            currNotifications = currNotifications.filter((option) => !option.message.endsWith(response.message + '.'));
            foundNotification.number++;
            (foundNotification.message = `You have ${foundNotification.number} new message(s) in channel '${response.message}'.`),
              currNotifications.push(foundNotification);
          }
        }
        break;
      }
    }
  }
}
