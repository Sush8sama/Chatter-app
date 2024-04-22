// @author Luna Mei Baeyens
// @date 2024-02-27

import type { WebSocket } from 'ws';
import {
  getCurrUserInput,
  waitForUser,
  type Option,
  createMenu,
  type OptionList,
  createList,
  createReadline,
  clearAllReadline,
} from './ui-utils.mjs';
import {
  clearLine,
  clearScreen,
  getBoldMessage,
  getItalicMessage,
  hideCursor,
  printOnScreenCoördinate,
  setCursorBottomLeft,
  showCursor,
  textInColor,
  textWithBackgroundInColor,
} from './ui-commands.mjs';
import { printUserOpenChannel } from '../chat-client/chat-client-send-messages.mjs';
import {
  getPublicKeys,
  getUserOpenChannel,
  getUserPrivateKey,
  isEncryptedChannel,
} from '../chat-client/chat-client.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import {
  ChannelInfoSchema,
  MessageInfo,
  MessageList,
  MessageResponse,
  Notification,
  View,
} from '../help-functions/type-parsing/protocol-types.mjs';
import { decryptData, encryptData } from '../help-functions/crypto/asymmetric-encryption.mjs';
import { sendFileChannel, viewDownloadedFiles } from './ui-files.mjs';
import { lookup } from './ui-lookup.mjs';
import { handleOpenChannel } from './ui-channels.mjs';
import { menu } from './ui-menu.mjs';
import { getChannelFriend } from './ui-invites.mjs';
import { displayNotification, notifications } from './ui-notifications.mjs';
import { help } from './ui-help.mjs';

let enterPressed = false;

/**
 * keeps asking for user input while user is in open channel
 */
export async function sendMessages(ws: WebSocket) {
  while (getUserOpenChannel() !== undefined) {
    clearAllReadline();
    enterPressed = false;
    showCursor();
    await sendNewUserMessages(ws);
  }
  hideCursor();
}

/**
 * keeps track of every keypress until user presses enter
 */
async function sendNewUserMessages(ws: WebSocket) {
  let currChoiceLR = 0;
  const rl = createReadline();
  while (!enterPressed) {
    printRows(currChoiceLR);
    const newValues = await waitForUser(ws, rl, 'messages', currChoiceLR, 0, 1, 0, enterPressed);
    currChoiceLR = newValues[0];
    enterPressed = newValues[2];
  }
  hideCursor();
}

/**
 * prints the user input and splits it across multiple lines if user input is very long
 */
function printRows(currChoiceLR: number) {
  let options = '  Options  ';
  const length = options.length;
  if (currChoiceLR === 1) {
    options = textWithBackgroundInColor(options, 'grey');
    hideCursor();
  } else if (currChoiceLR === 0 && getUserOpenChannel() !== undefined) {
    showCursor();
  }
  if (getCurrUserInput().length <= process.stdout.columns - length - printUserOpenChannel().length - 5) {
    if (getCurrUserInput().length === 0) {
      const row = getItalicMessage(textInColor('Press escape to close channel.', 'grey'));
      printOnScreenCoördinate(process.stdout.columns - length - 2, process.stdout.rows, '| ' + options);
      printOnScreenCoördinate(printUserOpenChannel().length + 1, process.stdout.rows, row);
      printOnScreenCoördinate(0, process.stdout.rows, printUserOpenChannel());
    } else {
      clearLine(process.stdout.rows);
      printOnScreenCoördinate(process.stdout.columns - length - 2, process.stdout.rows, '| ' + options);
      printOnScreenCoördinate(0, process.stdout.rows, printUserOpenChannel() + getCurrUserInput());
    }
  } else if (getCurrUserInput().length > process.stdout.columns - printUserOpenChannel().length - length - 5) {
    const numberOfRows =
      Math.floor(getCurrUserInput().length / (process.stdout.columns - printUserOpenChannel().length - length - 5)) + 1;
    let i = 0;
    while (i <= numberOfRows - 1) {
      const begin = i * (process.stdout.columns - printUserOpenChannel().length - length - 5);
      const end = (i + 1) * (process.stdout.columns - printUserOpenChannel().length - length - 5);
      let row = '';
      if (i === 0) {
        row = printUserOpenChannel() + getCurrUserInput().slice(begin, end);
      } else {
        row = getCurrUserInput().slice(begin, end);
      }
      clearLine(process.stdout.rows - numberOfRows);
      clearLine(process.stdout.rows - (numberOfRows - (i + 1)));
      if (i === 0) {
        printOnScreenCoördinate(
          process.stdout.columns - length - 2,
          process.stdout.rows - (numberOfRows - (i + 1)),
          '| ' + options,
        );
        printOnScreenCoördinate(0, process.stdout.rows - (numberOfRows - (i + 1)), row);
      } else {
        printOnScreenCoördinate(
          process.stdout.columns - length - 2,
          process.stdout.rows - (numberOfRows - (i + 1)),
          '| ',
        );
        printOnScreenCoördinate(printUserOpenChannel().length + 1, process.stdout.rows - (numberOfRows - (i + 1)), row);
      }
      i++;
    }
  }
}

/**
 * sends message to server unless message is ''
 */
export function handleTypedMessage(message: string, ws: WebSocket) {
  if (message === 'close_channel' && getUserOpenChannel() !== undefined) {
    clearScreen();
    const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
      channelName: getUserOpenChannel(),
      channelID: getUserOpenChannel(),
      user: '',
      action: 'close',
    });
    sendData(JSON.stringify(channel), 'ChannelInfoSchema', ws);
  } else if (getUserOpenChannel() !== undefined && message !== '') {
    clearScreen();
    let msg: string | [string, string][] = message;
    if (isEncryptedChannel()) {
      const inputData = Buffer.from(msg);
      const encrypted = new Map<string, string>();
      const publicKeys = getPublicKeys();
      for (const [userId, publicKey] of publicKeys) {
        const encryptedData = encryptData(publicKey, inputData);
        const encryptedMsg = encryptedData.toString('base64');
        encrypted.set(userId, encryptedMsg);
      }
      msg = Array.from(encrypted.entries());
    }
    const messageInfo: MessageInfo = MessageInfo.parse({
      M_id: 'message - ' + new Date(Date.now()).toUTCString() + new Date(Date.now()).getMilliseconds(),
      time: new Date(Date.now()).toUTCString(),
      sender: '',
      msg: msg,
      channel: getUserOpenChannel(),
      to: '',
      action: 'send',
    });
    sendData(JSON.stringify(messageInfo), 'MessageInfo', ws);
  } else if (message === '') {
    clearLine(process.stdout.rows - 1);
  }
}

/**
 * displays all messages
 */
export function displayMessages(parsed: MessageResponse, ws: WebSocket) {
  if (getUserOpenChannel() !== parsed.channel) {
    const notification: Notification = {
      type: 'message',
      action: '',
      channel: parsed.channel,
      user: '',
    };
    displayNotification(notification, ws);
  }
  if (parsed.goal.includes(`open`)) {
    clearScreen();
  }
  let message = parsed.message;
  if (parsed.isEncrypted && message !== '') {
    // TODO: message should never be able to be empty
    const privateKey = getUserPrivateKey();
    if (privateKey !== undefined) {
      const messageData = Buffer.from(message, 'base64');
      const decryptedData = decryptData(privateKey, messageData);
      const decryptedMsg = decryptedData.toString('utf-8');
      message = decryptedMsg;
    } else {
      clearLine(0);
      printOnScreenCoördinate(0, 0, 'Error: no private key found.');
    }
  }
  const options = '|   Options  ';
  const messagePadding = process.stdout.columns - parsed.sender.length + 9;
  printOnScreenCoördinate(
    0,
    process.stdout.rows - 1,
    '\r' + '\n' + getBoldMessage(parsed.sender) + ' ' + message.padEnd(messagePadding) + '\n',
  );
  printOnScreenCoördinate(process.stdout.columns - options.length, process.stdout.rows, options);
  setCursorBottomLeft();
  if (getCurrUserInput() === '') {
    const row = getItalicMessage(textInColor('Press escape to close channel.', 'grey'));
    printOnScreenCoördinate(printUserOpenChannel().length + 1, process.stdout.rows, row);
    setCursorBottomLeft();
    process.stdout.write(printUserOpenChannel());
  } else {
    process.stdout.write(printUserOpenChannel() + getCurrUserInput());
  }
}

export function displayMessageList(messageList: MessageList) {
  const availableRows = Math.floor((process.stdout.rows - 3) / 2) + 1;
  const list = messageList.list.slice(-availableRows);

  clearScreen();
  let i = 0;
  for (const item of list.reverse()) {
    let message = item.message;
    if (item.isEncrypted && message !== '') {
      // TODO: message should never be able to be empty
      const privateKey = getUserPrivateKey();
      if (privateKey !== undefined) {
        const messageData = Buffer.from(message, 'base64');
        const decryptedData = decryptData(privateKey, messageData);
        const decryptedMsg = decryptedData.toString('utf-8');
        message = decryptedMsg;
      } else {
        clearLine(0);
        printOnScreenCoördinate(0, 0, 'Error: no private key found.');
      }
    }
    printOnScreenCoördinate(0, process.stdout.rows - 2 - 2 * i, getBoldMessage(item.sender) + ' ' + message);
    i++;
  }
  const options = '|   Options  ';
  printOnScreenCoördinate(0, process.stdout.rows - 1, '_'.repeat(process.stdout.columns));
  printOnScreenCoördinate(process.stdout.columns - options.length, process.stdout.rows, options);
  setCursorBottomLeft();
  if (getCurrUserInput() === '') {
    const row = getItalicMessage(textInColor('Press escape to close channel.', 'grey'));
    printOnScreenCoördinate(printUserOpenChannel().length + 1, process.stdout.rows, row);
    setCursorBottomLeft();
    process.stdout.write(printUserOpenChannel());
  } else {
    process.stdout.write(printUserOpenChannel() + getCurrUserInput());
  }
}

/**
 * channel options menu
 */
export function handleChannelOptions(channel: string, ws: WebSocket) {
  const message = 'Do you want to send or download files, lookup messages, view users or invite a friend?';
  const options: Option[] = [
    { label: ' Send file ', action: () => void sendFileChannel(channel, ws) },
    { label: ' Download file ', action: () => viewDownloadedFiles(channel, ws) },
    { label: ' Lookup ', action: () => void lookup(channel, ws, false) },
  ];
  if (channel.length <= 20) {
    options.push({ label: ' View users ', action: () => handleViewUsers(channel, ws) });
    options.push({ label: ' Invite ', action: () => getChannelFriend(channel, ws) });
    options.push({ label: ' Help ', action: () => void help(channel, 'channelOptions', ws) });
  } else {
    options.push({ label: ' Help ', action: () => void help(channel, 'privateChannelOptions', ws) });
  }
  options.push({ label: ' Notifications ', action: () => notifications(ws) });

  let escape: Option;
  if (channel !== undefined) {
    escape = { label: ' Back to channel ', action: () => handleOpenChannel(channel, ws) };
  } else {
    escape = { label: ' Back to channel ', action: () => menu(ws) };
  }

  void createMenu(message, options, escape, ws);
}

/**
 * asks server for all the users in the channel
 */
export function handleViewUsers(channel: string | undefined, ws: WebSocket) {
  if (channel !== undefined) {
    const viewFriends: View = View.parse({
      view: 'users',
      action: '',
      user: '',
      channel: channel,
    });
    const viewFriendsString = JSON.stringify(viewFriends, null);
    sendData(viewFriendsString, 'View', ws);
  }
}

/**
 * shows all the users that joined that channel
 */
export function displayUsers(list: string[], channel: string, ws: WebSocket) {
  const message = 'The following user joined this channel:';
  const optionList: OptionList[] = [];
  const options: Option[] = [];
  const escape: Option = { label: ' Back to channel ', action: () => handleOpenChannel(channel, ws) };

  void createList(message, '', list, optionList, options, escape, ws);
}
