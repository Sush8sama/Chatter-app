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
import { handleOpenChannel } from './ui-channels.mjs';
import { viewAllFriends, viewAllRequests } from './ui-friends.mjs';
import { getUsername } from '../help-functions/login/login.mjs';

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
  const message = 'NOTIFICATIONS';
  const emptyListMsg = 'You have no current notifications';
  const optionList: OptionList[] = [
    { label: ' Remove ', action: (notification: string) => removeNotification(notification, ws) },
    { label: ' View ', action: (notification: string) => handleNotification(notification) },
  ];
  const options: Option[] = [];
  const escape: Option = { label: 'Back to menu', action: () => menu(ws) };
  clearScreen();
  void createList(
    message,
    emptyListMsg,
    currNotifications.map((notification) => notification.message),
    optionList,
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
    let message = '';
    if (getUserOpenChannel() === response.message) {
      message = response.message.padEnd(process.stdout.columns);
    } else if (getUserOpenChannel() !== response.message) {
      if (response.message.length > 20) {
        const tmp = response.message.split('$')[0];
        if (tmp !== undefined) {
          message = `You have a new message from '${tmp}'.`.padEnd(process.stdout.columns);
        } else {
          message = `You have a new message from '${response.message}'.`.padEnd(process.stdout.columns);
        }
      } else {
        message = `You have a new message in channel '${response.message}'.`.padEnd(process.stdout.columns);
      }
    }
    console.log('\n');
    printOnScreenCoördinate(0, process.stdout.rows - 3, '\r' + '\n' + message + '\n');
    const options = '|   Options  ';
    printOnScreenCoördinate(process.stdout.columns - options.length, process.stdout.rows, options);
    setCursorBottomLeft();
    process.stdout.write(printUserOpenChannel() + getCurrUserInput());
  } else if (getUserOpenChannel() === undefined) {
    setCursorTopLeft();
    console.log(`You have a new notification.`.padEnd(process.stdout.columns));
  }
  let currNotification: Notification = {
    message: response.message,
    function: () => menu(ws),
    number: 0,
  };
  switch (response.goal) {
    case 'join':
    case 'leave': {
      const channel = response.message.split(' ')[3];
      if (channel !== undefined) {
        currNotification.function = () => handleOpenChannel(channel.slice(1, channel.length - 1), ws);
        currNotifications.push(currNotification);
      }
      break;
    }
    case 'inviteFriend': {
      currNotification.function = () => viewAllInvites(ws);
      currNotifications.push(currNotification);
      break;
    }
    case 'add': {
      currNotification.function = () => viewAllRequests(ws);
      currNotifications.push(currNotification);
      break;
    }
    case 'accept': {
      currNotification.function = () => viewAllFriends(ws);
      currNotifications.push(currNotification);
      break;
    }
    case 'allUsers': {
      const channel = response.message.split(' ')[3];
      if (channel !== undefined) {
        currNotification.function = () => handleOpenChannel(channel.slice(1, channel.length - 1), ws);
        currNotifications.push(currNotification);
      }
      break;
    }
    default: {
      if (response.goal.includes('show')) {
        if (response.message.length <= 20 || response.message.endsWith('InviteOnly')) {
          const currNumber = currNotifications.filter((option) => option.message.endsWith(response.message + '.'));
          if (currNumber.length === 0) {
            const number = 1;
            currNotification = {
              message: `You have ${number} new message(s) in channel '${response.message}'.`,
              function: () => handleOpenChannel(response.message, ws),
              number: number,
            };
            currNotifications.push(currNotification);
          } else {
            const foundNotification = currNotifications.find((notif) => notif.message.endsWith(response.message + '.'));
            if (foundNotification !== undefined) {
              currNotifications = currNotifications.filter(
                (option) => !option.message.endsWith(response.message + '.'),
              );
              foundNotification.number++;
              (foundNotification.message = `You have ${foundNotification.number} new message(s) in channel '${response.message}'.`),
                currNotifications.push(foundNotification);
            }
          }
        } else if (response.message.length > 20) {
          const tmp = response.message.split('$')[0];
          if (tmp !== undefined) {
            response.message = tmp;
          }
          const users: string[] = [response.message, getUsername()].sort();
          let channel: string = '';
          for (const user of users) {
            channel = channel + user;
          }
          channel = channel + 'private'.repeat(3);
          const currNumber = currNotifications.filter((option) => option.message.endsWith(response.message));
          if (currNumber.length === 0) {
            const number = 1;
            currNotification = {
              message: `You have ${number} new message(s) from '${response.message}'.`,
              function: () => handleOpenChannel(channel, ws),
              number: number,
            };
            currNotifications.push(currNotification);
          } else {
            const foundNotification = currNotifications.find((notif) => notif.message.endsWith(response.message));
            if (foundNotification !== undefined) {
              currNotifications = currNotifications.filter((option) => !option.message.endsWith(response.message));
              foundNotification.number++;
              (foundNotification.message = `You have ${foundNotification.number} new message(s) from '${response.message}'.`),
                currNotifications.push(foundNotification);
            }
          }
        }
      }
    }
  }
}
