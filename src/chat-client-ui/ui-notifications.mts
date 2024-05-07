// @author Luna Mei Baeyens
// @date 2024-03-06

import type { WebSocket } from 'ws';
import { createList, getCurrUserInput, type Option, type OptionList } from './ui-utils.mjs';
import { menu } from './ui-menu.mjs';
import { printUserOpenChannel } from '../chat-client/chat-client-send-messages.mjs';
import { getUserOpenChannel } from '../chat-client/chat-client.mjs';
import {
  clearScreen,
  getBoldMessage,
  printOnScreenCoördinate,
  setCursorBottomLeft,
  setCursorTopLeft,
} from './ui-commands.mjs';
import { Notification } from '../help-functions/type-parsing/protocol-types.mjs';
import { viewAllInvites } from './ui-invites.mjs';
import { handleOpenChannel } from './ui-channels.mjs';
import { viewAllRequests } from './ui-friends.mjs';
import { getUsername } from '../help-functions/login/login.mjs';

export interface StoredNotification {
  message: string;
  user: string;
  channel: string;
  function: () => void;
  number: number;
}
let currNotifications: StoredNotification[] = [];

/**
 * notification center
 */
export function notifications(ws: WebSocket, action: () => void = () => menu(ws)) {
  const message = 'NOTIFICATIONS';
  const emptyListMsg = 'You have no current notifications';
  const optionList: OptionList[] = [
    { label: ' Remove ', action: (notification: string) => removeNotification(notification, ws, action) },
    { label: ' View ', action: (notification: string) => handleNotification(notification) },
  ];
  const options: Option[] = [];
  const escape: Option = { label: 'Back to menu', action: action };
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
function removeNotification(chosenItem: string, ws: WebSocket, action: () => void) {
  currNotifications = currNotifications.filter((notification) => notification.message !== chosenItem);
  notifications(ws, action);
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
export function displayNotification(response: Notification, ws: WebSocket) {
  if (getUserOpenChannel() !== undefined) {
    let message = '';
    if (getUserOpenChannel() === response.channel) {
      message = getMessage(response.user, response.channel, response.action).padEnd(
        process.stdout.columns - Math.floor(process.stdout.columns / 5) - 3,
      );
    } else if (getUserOpenChannel() !== response.channel) {
      if (response.type === 'invite' || response.type === 'friends') {
        message = getMessage(response.user, response.channel, response.action).padEnd(
          process.stdout.columns - Math.floor(process.stdout.columns / 5) - 3,
        );
      } else if (response.channel.length > 20) {
        const tmp = response.channel; //.split('$')[0];
        if (tmp !== undefined) {
          message = `You have a new message from '${tmp}'.`.padEnd(
            process.stdout.columns - Math.floor(process.stdout.columns / 5) - 3,
          );
        } else {
          message = `You have a new message from '${response.user}'.`.padEnd(
            process.stdout.columns - Math.floor(process.stdout.columns / 5) - 3,
          );
        }
      } else if (response.channel.length <= 20) {
        message = `You have a new message in channel '${response.channel}'.`.padEnd(
          process.stdout.columns - Math.floor(process.stdout.columns / 5) - 3,
        );
      }
    }
    printOnScreenCoördinate(3, process.stdout.rows - 4, '');
    console.log(message);
    setCursorBottomLeft();
    printOnScreenCoördinate(3, process.stdout.rows - 1, getBoldMessage(printUserOpenChannel()) + getCurrUserInput());
  } else if (getUserOpenChannel() === undefined) {
    setCursorTopLeft();
    printOnScreenCoördinate(1, 1, `You have a new notification.`.padEnd(process.stdout.columns - 2));
  }
  let currNotification: StoredNotification = {
    message: getMessage(response.user, response.channel, response.action),
    function: () => menu(ws),
    number: 0,
    user: response.user,
    channel: response.channel,
  };
  switch (response.action) {
    case 'join':
    case 'leave': {
      currNotification.function = () => handleOpenChannel(response.channel, ws);
      currNotifications.push(currNotification);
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
    case 'allUsers': {
      currNotification.function = () => handleOpenChannel(response.channel, ws);
      currNotifications.push(currNotification);
      break;
    }
    case 'message': {
      if (response.channel.length <= 20) {
        const currNumber = currNotifications.filter(
          (option) => option.channel === response.channel && response.type === 'message',
        );
        if (currNumber.length === 0) {
          const number = 1;
          currNotification = {
            message: `You have ${number} new message(s) in channel '${response.channel}'.`,
            function: () => handleOpenChannel(response.channel, ws),
            number: number,
            user: '',
            channel: response.channel,
          };
          currNotifications.push(currNotification);
        } else {
          const foundNotification = currNotifications.find(
            (notif) => notif.channel === response.channel && response.type === 'message',
          );
          if (foundNotification !== undefined) {
            currNotifications = currNotifications.filter((option) => !(option.channel === response.channel));
            foundNotification.number++;
            (foundNotification.message = `You have ${foundNotification.number} new message(s) in channel '${response.channel}'.`),
              currNotifications.push(foundNotification);
          }
        }
      } else if (response.channel.length > 20) {
        let tmp = response.channel.split('privateprivateprivate')[0];
        if (tmp !== undefined) {
          const tmp2 = tmp.split(getUsername())[0];
          if (tmp2 === '') {
            tmp = tmp.split(getUsername())[1];
          }
          if (tmp !== undefined) {
            response.channel = tmp;
          }
        }
        const users: string[] = [response.channel, getUsername()].sort();
        let channel: string = '';
        for (const user of users) {
          channel = channel + user;
        }
        channel = channel + 'private'.repeat(3);
        const currNumber = currNotifications.filter((option) => option.channel === response.channel);
        if (currNumber.length === 0) {
          const number = 1;
          currNotification = {
            message: `You have ${number} new message(s) from '${response.channel}'.`,
            function: () => handleOpenChannel(channel, ws),
            number: number,
            user: '',
            channel: channel,
          };
          currNotifications.push(currNotification);
        } else {
          const foundNotification = currNotifications.find(
            (notif) => notif.channel === response.channel && response.type === 'message',
          );
          if (foundNotification !== undefined) {
            currNotifications = currNotifications.filter((option) => !(option.channel === response.channel));
            foundNotification.number++;
            (foundNotification.message = `You have ${foundNotification.number} new message(s) from '${response.channel}'.`),
              currNotifications.push(foundNotification);
          }
        }
      }
    }
  }
}

function getMessage(user: string, channel: string, action: string): string {
  const messageTemplate = possibleMessages[action];
  if (messageTemplate) {
    return messageTemplate.replace('${user}', user).replace('${channel}', channel);
  } else return '';
}

const possibleMessages: Record<string, string> = {
  join: "'${user}' joined channel '${channel}'.",
  leave: "'${user}' left channel '${channel}'.",
  inviteFriend: "'${user}' invited you to join '${channel}'.",
  add: "'${user}' sent you a friend request.",
};
