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
  printBorder,
  printOnScreenCoördinate,
  setCursorBottomLeft,
  setCursorTopLeft,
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
  setUserOpenChannel,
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
import { channels, handleOpenChannel } from './ui-channels.mjs';
import { menu } from './ui-menu.mjs';
import { getChannelFriend } from './ui-invites.mjs';
import { displayNotification, notifications } from './ui-notifications.mjs';
import { help } from './ui-help.mjs';
import { getUsername } from '../help-functions/login/login.mjs';
import { viewAllFriends } from './ui-friends.mjs';

let enterPressed = false;
let currChoiceUD = 2;

const allMessages: MessageResponse[] = [];

export function clearAllMessages() {
  while (allMessages.length !== 0) {
    allMessages.pop();
  }
}

export function getMaxMessageLength(): number {
  return (
    process.stdout.columns -
    Math.floor(process.stdout.columns / 5) -
    (getUserOpenChannel() === undefined ? 9 : getUserOpenChannel()!.length) -
    8
  );
}

export enum PossiblePositions {
  TITLE,
  MESSAGES,
  OPTIONS,
  TYPING,
  NOT_RELATED,
}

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
  let isOverview = false;
  let currScreen: PossiblePositions = PossiblePositions.TYPING;
  const actionChannel = getUserOpenChannel();
  const rl = createReadline();

  let channel = getUserOpenChannel();
  if (channel !== undefined) {
    const length = channel.length;
    if (channel.length > 20) {
      const tmp = channel.split('privateprivateprivate')[0];
      if (tmp !== undefined) {
        const tmp2 = tmp.split(getUsername())[0];
        if (tmp2 !== undefined && tmp2 !== '') {
          channel = tmp2;
        } else {
          const tmp3 = tmp.split(getUsername())[1];
          if (tmp3 !== undefined && tmp3 !== '') {
            channel = tmp3;
          }
        }
      }
    }
    while (!enterPressed) {
      printScreenWithOptions(currScreen, currChoiceLR, currChoiceUD, channel, length, isOverview);
      const newValues = await waitForUser(
        ws,
        rl,
        'messages',
        currChoiceLR,
        currChoiceUD,
        1,
        isOverview ? 2 : channel.length <= 20 ? 6 : 4,
        enterPressed,
        false,
        isOverview,
        currScreen,
      );
      currChoiceLR = newValues[0];
      currChoiceUD = newValues[1];
      enterPressed = newValues[2];
      const oldIsOverview = isOverview;
      isOverview = newValues[4];
      if (oldIsOverview === true && isOverview === false) {
        if (currChoiceLR === 0) {
          if (currChoiceUD === 0) {
            currScreen = PossiblePositions.TITLE;
          } else if (currChoiceUD === 1) {
            currScreen = PossiblePositions.MESSAGES;
          } else if (currChoiceUD === 2) {
            currScreen = PossiblePositions.TYPING;
          }
        } else if (currChoiceLR === 1) {
          currScreen = PossiblePositions.OPTIONS;
        }
        currChoiceUD = 0;
      }
      if (oldIsOverview === false && isOverview === true) {
        if (currScreen === PossiblePositions.TYPING) {
          currChoiceLR = 0;
          currChoiceUD = 2;
        } else if (currScreen === PossiblePositions.MESSAGES) {
          currChoiceLR = 0;
          currChoiceUD = 1;
        } else if (currScreen === PossiblePositions.TITLE) {
          currChoiceLR = 0;
          currChoiceUD = 0;
        } else if (currScreen === PossiblePositions.OPTIONS) {
          currChoiceLR = 1;
          currChoiceUD = 0;
        }
      }
    }

    if (currScreen === PossiblePositions.TITLE) {
      rl.close();
      setUserOpenChannel(undefined);
      if (length <= 20) {
        channels(ws);
      } else {
        viewAllFriends(ws);
      }
    } else if (currScreen === PossiblePositions.OPTIONS) {
      rl.close();
      setUserOpenChannel(undefined);
      clearScreen();
      let action: () => void = () => (length <= 20 ? channels(ws) : viewAllFriends(ws));
      if (actionChannel !== undefined) {
        action = () => handleOpenChannel(actionChannel, ws);
      }
      if (channel !== undefined) {
        switch (currChoiceUD) {
          case 0:
            void sendFileChannel(channel, ws);
            break;
          case 1:
            void viewDownloadedFiles(channel, ws);
            break;
          case 2:
            void lookup(channel, ws, false);
            break;
          case 3:
            if (length <= 20) {
              handleViewUsers(channel, ws);
            } else {
              notifications(ws, action);
            }
            break;
          case 4:
            if (length <= 20) {
              getChannelFriend(channel, ws);
            } else {
              void help(channel, 'privateChannelOptions', ws);
            }
            break;
          case 5:
            if (length <= 20) {
              notifications(ws, action);
            }
            break;
          case 6:
            if (length <= 20) {
              void help(channel, 'channelOptions', ws);
            }
            break;
        }
      }
    }
  }
  hideCursor();
}

function printScreenWithOptions(
  current: PossiblePositions,
  currChoiceLR: number,
  currChoiceUD: number,
  channel: string,
  length: number,
  isOverview: boolean,
) {
  setCursorTopLeft();
  clearScreen();

  printBorder(
    0,
    1,
    process.stdout.columns - Math.floor(process.stdout.columns / 5),
    3,
    isOverview
      ? currChoiceLR === 0
        ? currChoiceUD === 0
          ? 'magenta'
          : 'white'
        : 'white'
      : current === PossiblePositions.TITLE
      ? 'green'
      : 'white',
  );
  printBorder(
    process.stdout.columns - Math.floor(process.stdout.columns / 5) + 1,
    1,
    Math.floor(process.stdout.columns / 5),
    process.stdout.rows,
    isOverview ? (currChoiceLR === 1 ? 'magenta' : 'white') : current === PossiblePositions.OPTIONS ? 'green' : 'white',
  );
  printBorder(
    0,
    4,
    process.stdout.columns - Math.floor(process.stdout.columns / 5),
    process.stdout.rows - 6,
    isOverview
      ? currChoiceLR === 0
        ? currChoiceUD === 1
          ? 'magenta'
          : 'white'
        : 'white'
      : current === PossiblePositions.MESSAGES
      ? 'green'
      : 'white',
  );
  printBorder(
    0,
    process.stdout.rows - 2,
    process.stdout.columns - Math.floor(process.stdout.columns / 5),
    3,
    isOverview
      ? currChoiceLR === 0
        ? currChoiceUD === 2
          ? 'magenta'
          : 'white'
        : 'white'
      : current === PossiblePositions.TYPING
      ? 'green'
      : 'white',
  );
  printOnScreenCoördinate(
    Math.floor((process.stdout.columns - Math.floor(process.stdout.columns / 5)) / 2) -
      Math.floor((7 + length <= 20 ? length : channel.length) / 2),
    2,
    getBoldMessage(length <= 20 ? 'CHANNEL: ' + channel : 'FRIEND: ' + channel),
  );
  printOnScreenCoördinate(
    2,
    2,
    current === PossiblePositions.TITLE && !isOverview ? textWithBackgroundInColor(' < Back ', 'grey') : ' < Back ',
  );

  printOnScreenCoördinate(
    process.stdout.columns - Math.floor(Math.floor(process.stdout.columns / 5) / 2) - 4,
    2,
    getBoldMessage('OPTIONS:'),
  );
  const list = [' Send file ', ' Download file ', ' Message lookup '];
  if (length <= 20) {
    list.push(' View users ', ' Invite ');
  }
  list.push(' Notifications ', ' Help ');
  let i = 0;
  for (const item of list) {
    printOnScreenCoördinate(
      process.stdout.columns - Math.floor(process.stdout.columns / 5) + 3,
      4 + i,
      '-> ' +
        (!isOverview && current === PossiblePositions.OPTIONS && currChoiceUD === list.indexOf(item)
          ? textWithBackgroundInColor(item, 'grey')
          : item),
    );
    i += 2;
  }
  displayMessageList({ list: allMessages, channel: channel }, false);
  printOnScreenCoördinate(
    3,
    process.stdout.rows - 1,
    ' '.repeat(process.stdout.columns - Math.floor(process.stdout.columns / 5) - 3),
  );
  if (getCurrUserInput() === '') {
    const row = getItalicMessage(
      textInColor('Press escape to switch between windows and press escape twice to close channel.', 'grey'),
    );
    printOnScreenCoördinate((length <= 20 ? channel.length : 2) + 6, process.stdout.rows - 1, row);
  }
  printOnScreenCoördinate(
    2,
    process.stdout.rows - 1,
    ` ${getBoldMessage((length <= 20 ? channel + ' ' : '') + '>')} ${getCurrUserInput()}`,
  );
  if (current !== PossiblePositions.TYPING) {
    hideCursor();
  } else {
    showCursor();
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
    const row = getItalicMessage(
      textInColor('Press escape to switch between windows and press escape twice to close channel.', 'grey'),
    );
    printOnScreenCoördinate(printUserOpenChannel().length + 1, process.stdout.rows, row);
    setCursorBottomLeft();
    process.stdout.write(printUserOpenChannel());
  } else {
    process.stdout.write(printUserOpenChannel() + getCurrUserInput());
  }
}

export function displayMessageList(messageList: MessageList, needsUpdating: boolean) {
  const xStart = 3;
  const yStart = process.stdout.rows - 4;
  const availableRows = Math.floor((process.stdout.rows - 4) / 2) - 1;
  if (needsUpdating) {
    if (allMessages.length === 0) {
      messageList.list.forEach((message) => allMessages.push(message));
    } else {
      const lastMessage = messageList.list.pop();
      if (lastMessage !== undefined) {
        allMessages.push(lastMessage);
      }
    }
  }

  const list = allMessages.slice(-availableRows);

  // // Display the messages
  // console.log('Displaying messages:');
  // messagesToShow.forEach((message, index) => {
  //   console.log(`${startIndex + index + 1}. ${message}`);
  // });

  // const list = messageList.list.slice(-availableRows);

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
    printOnScreenCoördinate(
      3,
      yStart - 2 * i,
      ' '.repeat(process.stdout.columns - Math.floor(process.stdout.columns / 5) - 3),
    );
    printOnScreenCoördinate(xStart, yStart - 2 * i, getBoldMessage(item.sender) + ' ' + message);
    i++;
  }
  // if (getCurrUserInput() === '') {
  //   const row = getItalicMessage(
  //     textInColor('Press escape to switch between windows and press escape twice to close channel.', 'grey'),
  //   );
  //   printOnScreenCoördinate(
  //     (messageList.channel.length <= 20 ? messageList.channel.length : 2) + 6,
  //     process.stdout.rows - 1,
  //     row,
  //   );
  // }
  // printOnScreenCoördinate(
  //   2,
  //   process.stdout.rows - 1,
  //   ` ${getBoldMessage(
  //     (messageList.channel.length <= 20 ? messageList.channel + ' ' : '') + '>',
  //   )} ${getCurrUserInput()}`,
  // );

  showCursor();
}

/**
 * channel options menu
 */
export function handleChannelOptions(channel: string, ws: WebSocket) {
  const action: () => void = () => handleChannelOptions(channel, ws);
  const message = `Do you want to send or download files${channel.length > 20 ? ' or' : ','} lookup messages${
    channel.length > 20 ? '?' : ', view users or invite a friend?'
  }`;
  const options: Option[] = [
    { label: ' Send file ', action: () => void sendFileChannel(channel, ws) },
    { label: ' Download file ', action: () => viewDownloadedFiles(channel, ws) },
    { label: ' Lookup ', action: () => void lookup(channel, ws, false) },
  ];
  if (channel.length <= 20 || channel.endsWith('InviteOnly')) {
    options.push({ label: ' View users ', action: () => handleViewUsers(channel, ws) });
    options.push({ label: ' Invite ', action: () => getChannelFriend(channel, ws) });
    options.push({ label: ' Help ', action: () => void help(channel, 'channelOptions', ws) });
  } else {
    options.push({ label: ' Help ', action: () => void help(channel, 'privateChannelOptions', ws) });
  }
  options.push({ label: ' Notifications ', action: () => notifications(ws, action) });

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

// if (channel !== undefined) {
//   const options: Option[] = [
//     { label: ' Send file ', action: () => void sendFileChannel(channel, ws) },
//     { label: ' Download file ', action: () => viewDownloadedFiles(channel, ws) },
//     { label: ' Lookup ', action: () => void lookup(channel, ws, false) },
//   ];
//   if (channel.length <= 20) {
//     options.push({ label: ' View users ', action: () => handleViewUsers(channel, ws) });
//     options.push({ label: ' Invite ', action: () => getChannelFriend(channel, ws) });
//     options.push({ label: ' Help ', action: () => void help(channel, 'channelOptions', ws) });
//   } else {
//     options.push({ label: ' Help ', action: () => void help(channel, 'privateChannelOptions', ws) });
//   }
//   options.push({ label: ' Notifications ', action: () => notifications(ws) });
// }

// } else if (oldOverview === true && isOverview === false) {
//   if (currChoiceLR === 0) {
//     if (currChoiceUD === 0) {
//       currScreen = PossiblePositions.TITLE;
//     } else if (currChoiceUD === 1) {
//       currScreen = PossiblePositions.MESSAGES;
//     } else {
//       currScreen = PossiblePositions.TYPING;
//     }
//   } else {
//     currScreen = PossiblePositions.OPTIONS;
//   }
//   currChoiceUD = 0;

// /**
//  * prints the user input and splits it across multiple lines if user input is very long
//  */
// function printRows(currChoiceLR: number) {
//   let options = '  Options  ';
//   const length = options.length;
//   if (currChoiceLR === 1) {
//     options = textWithBackgroundInColor(options, 'grey');
//     hideCursor();
//   } else if (currChoiceLR === 0 && getUserOpenChannel() !== undefined) {
//     showCursor();
//   }
//   if (getCurrUserInput().length <= process.stdout.columns - length - printUserOpenChannel().length - 5) {
//     if (getCurrUserInput().length === 0) {
//       const row = getItalicMessage(textInColor('Press escape to close channel.', 'grey'));
//       printOnScreenCoördinate(process.stdout.columns - length - 2, process.stdout.rows, '| ' + options);
//       printOnScreenCoördinate(printUserOpenChannel().length + 1, process.stdout.rows, row);
//       printOnScreenCoördinate(0, process.stdout.rows, printUserOpenChannel());
//     } else {
//       clearLine(process.stdout.rows);
//       printOnScreenCoördinate(process.stdout.columns - length - 2, process.stdout.rows, '| ' + options);
//       printOnScreenCoördinate(0, process.stdout.rows, printUserOpenChannel() + getCurrUserInput());
//     }
//   } else if (getCurrUserInput().length > process.stdout.columns - printUserOpenChannel().length - length - 5) {
//     const numberOfRows =
//       Math.floor(getCurrUserInput().length / (process.stdout.columns - printUserOpenChannel().length - length - 5)) + 1;
//     let i = 0;
//     while (i <= numberOfRows - 1) {
//       const begin = i * (process.stdout.columns - printUserOpenChannel().length - length - 5);
//       const end = (i + 1) * (process.stdout.columns - printUserOpenChannel().length - length - 5);
//       let row = '';
//       if (i === 0) {
//         row = printUserOpenChannel() + getCurrUserInput().slice(begin, end);
//       } else {
//         row = getCurrUserInput().slice(begin, end);
//       }
//       clearLine(process.stdout.rows - numberOfRows);
//       clearLine(process.stdout.rows - (numberOfRows - (i + 1)));
//       if (i === 0) {
//         printOnScreenCoördinate(
//           process.stdout.columns - length - 2,
//           process.stdout.rows - (numberOfRows - (i + 1)),
//           '| ' + options,
//         );
//         printOnScreenCoördinate(0, process.stdout.rows - (numberOfRows - (i + 1)), row);
//       } else {
//         printOnScreenCoördinate(
//           process.stdout.columns - length - 2,
//           process.stdout.rows - (numberOfRows - (i + 1)),
//           '| ',
//         );
//         printOnScreenCoördinate(printUserOpenChannel().length + 1, process.stdout.rows - (numberOfRows - (i + 1)), row);
//       }
//       i++;
//     }
//   }
// }
