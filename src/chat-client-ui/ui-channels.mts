// @author Luna Mei Baeyens
// @date 2024-02-24

import readline from 'readline';
import {
  clearScreen,
  hideCursor,
  printOnScreenCoördinate,
  setCursorBottomLeft,
  setCursorTopLeft,
  showCursor,
} from './ui-commands.mjs';
import type { WebSocket } from 'ws';
import { menu } from './ui-menu.mjs';
import { sendMessages } from './ui-messages.mjs';

import {
  createDynamicList,
  createList,
  getCurrUserInput,
  waitForUser,
  type Option,
  type OptionList,
} from './ui-utils.mjs';
import { printUserOpenChannel } from '../chat-client/chat-client-send-messages.mjs';
import { addPublicKeys, flushPublicKeys, removePublicKeys, setUserOpenChannel } from '../chat-client/chat-client.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { ChannelInfoSchema, ChannelResponse, View } from '../help-functions/type-parsing/protocol-types.mjs';
import { viewAllInvites } from './ui-invites.mjs';
import { help } from './ui-help.mjs';
import { viewAllFriends } from './ui-friends.mjs';

/**
 * menu for channels
 */
export function displayChannelMenu(list: string[], ws: WebSocket) {
  const msg = 'CHANNELS MENU';
  const emptyListMsg = 'You have not joined any channels.';
  const optionsList: OptionList[] = [
    { label: ' Leave ', action: (chosenItem: string) => handleChannelAction('leave', chosenItem, ws) },
    { label: ' Open ', action: (chosenItem: string) => handleOpenChannel(chosenItem, ws) },
  ];
  const options: Option[] = [
    { label: ' Invites ', action: () => viewAllInvites(ws) },
    { label: ' Create ', action: () => void handleCreateChannel(ws) },
    { label: ' Join ', action: () => viewAllChannels(ws) },
    { label: ' Help ', action: () => void help('', 'channels', ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => void menu(ws) };

  void createList(msg, emptyListMsg, list, optionsList, options, escape, ws);
}

/**
 * gets all channels a user joined from the server
 */
export function channels(ws: WebSocket) {
  const view: View = View.parse({
    view: 'channels',
    action: 'channels',
    user: '',
    channel: '',
  });
  sendData(JSON.stringify(view), 'View', ws);
}

/**
 * sends the channel the user wants to open to the server
 */
export function handleOpenChannel(channel: string, ws: WebSocket) {
  const channelInfo: ChannelInfoSchema = ChannelInfoSchema.parse({
    channelName: channel,
    channelID: channel,
    user: '',
    action: 'open',
  });
  clearScreen();
  setCursorBottomLeft();
  sendData(JSON.stringify(channelInfo), 'ChannelInfoSchema', ws);
}

/**
 * asks the name of the channel the user wants to create
 */
export async function handleCreateChannel(ws: WebSocket) {
  setCursorTopLeft();
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  let enterPressed = false;
  let escapePressed = false;
  let channelName = '';
  showCursor();
  while (!enterPressed && !escapePressed) {
    printOnScreenCoördinate(0, 0, `Please enter a channel name (max 20 characters): ${channelName}`);
    showCursor();
    const newValues = await waitForUser(ws, rl, undefined, 0, 0, 0, 0, enterPressed, escapePressed);
    enterPressed = newValues[2];
    escapePressed = newValues[3];
    channelName = newValues[4];
    printOnScreenCoördinate(0, 0, `Please enter a channel name (max 20 characters): ${channelName}`);
  }
  if (channelName === '' || escapePressed) {
    channels(ws);
  } else {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    enterPressed = false;
    let isEncrypted = '';
    const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
      channelName: channelName,
      channelID: channelName,
      user: '',
      action: 'create',
    });
    printOnScreenCoördinate(0, 3, 'Do you want to encrypt the channel (end-to-end)? (y/n): ');
    showCursor();
    while (!enterPressed && !escapePressed) {
      const newValues = await waitForUser(ws, rl, undefined, 0, 0, 0, 0, enterPressed, escapePressed);
      enterPressed = newValues[2];
      escapePressed = newValues[3];
      isEncrypted = newValues[4];
    }
    if (escapePressed) {
      channels(ws);
    } else {
      if (isEncrypted === 'y') {
        channel.action = 'create_encrypted';
      }
      rl.close();
    }
    if (escapePressed) {
      channels(ws);
    } else {
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        terminal: true,
      });
      enterPressed = false;
      let isInviteOnly = '';
      printOnScreenCoördinate(0, 5, 'Do you want to make the channel invite only? (y/n): ');
      showCursor();
      while (!enterPressed && !escapePressed) {
        const newValues = await waitForUser(ws, rl, undefined, 0, 0, 0, 0, enterPressed, escapePressed);
        enterPressed = newValues[2];
        escapePressed = newValues[3];
        isInviteOnly = newValues[4];
      }
      if (escapePressed) {
        channels(ws);
      } else {
        if (isInviteOnly === 'y') {
          channel.action = channel.action + '+InviteOnly';
        }
        rl.close();
        clearScreen();
      }

      sendData(JSON.stringify(channel), 'ChannelInfoSchema', ws);
    }
  }
}

export function viewAllChannels(ws: WebSocket) {
  const view: View = View.parse({
    view: 'allChannels',
    action: 'allChannels',
    user: '',
    channel: '',
  });
  sendData(JSON.stringify(view), 'View', ws);
}

/**
 * asks the name of the channel the user wants to join
 */
export function joinChannelUI(list: string[], ws: WebSocket) {
  const message = 'Please type or select the channel you want to join:';
  const emptyListMsg = 'There are no channels that match your current input.';
  const option: OptionList = {
    label: ' Channel ',
    action: (channel: string) => handleChannelAction('join', channel, ws),
  };
  const escape: Option = { label: 'Back to menu', action: () => channels(ws) };

  void createDynamicList(message, emptyListMsg, list, option, escape, ws);
}

/**
 * sends the name of the channel the user wants to join to the server
 */
function handleChannelAction(action: string, channel: string, ws: WebSocket) {
  const channelInfo: ChannelInfoSchema = ChannelInfoSchema.parse({
    channelName: channel,
    channelID: channel,
    user: '',
    action: action,
  });
  sendData(JSON.stringify(channelInfo), 'ChannelInfoSchema', ws);
}

/**
 * displays the success or failure message and brings user to a new screen or gives a list of channels
 */
export async function displayChannelMessage(response: ChannelResponse, ws: WebSocket) {
  if (!response.isSucces) {
    setCursorTopLeft();
    hideCursor();
    setUserOpenChannel(undefined);
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    console.log(response.message);

    if (response.data !== undefined && response.data !== null) {
      // TODO: zod?
      const publicKeys = JSON.parse(response.data) as Map<string, string>;
      if (response.message !== undefined) {
        const userHasLeft = response.message.includes('left channel');
        if (userHasLeft) {
          removePublicKeys(publicKeys);
        } else {
          addPublicKeys(publicKeys);
        }
      }
    }

    let enterPressed = false;
    let escapePressed = false;
    printOnScreenCoördinate(0, 3, 'Press enter to go back to the menu\n');
    hideCursor();
    while (!enterPressed && !escapePressed) {
      const newValues = await waitForUser(ws, rl, undefined, 0, 0, 0, 0, enterPressed, escapePressed);
      enterPressed = newValues[2];
      escapePressed = newValues[3];
    }
    channels(ws);
  } else if (response.goal === 'create' || response.goal === 'joinChannel') {
    if (response.data !== undefined && response.data !== null) {
      // TODO: zod?
      const publicKeys = JSON.parse(response.data) as Map<string, string>;
      if (response.message !== undefined) {
        const userHasLeft = response.message.includes('left channel');
        if (userHasLeft) {
          removePublicKeys(publicKeys);
        } else {
          addPublicKeys(publicKeys);
        }
      }
    }
    handleOpenChannel(response.message, ws);
  } else if (response.goal === 'leaveChannel') {
    channels(ws);
  } else if (response.goal === 'close') {
    hideCursor();
    setUserOpenChannel(undefined);
    if (response.message.length <= 20 || response.message.endsWith('InviteOnly')) {
      channels(ws);
    } else {
      viewAllFriends(ws);
    }
  } else if (response.goal === 'open' && response.isSucces) {
    if (response.message !== undefined) {
      setUserOpenChannel(response.message);
      flushPublicKeys();
      if (response.data !== undefined && response.data !== null) {
        // TODO: zod?
        const publicKeys = JSON.parse(response.data) as Map<string, string>;
        addPublicKeys(publicKeys);
      }
    }
    process.stdout.write(printUserOpenChannel());
    void sendMessages(ws);
  } else if (response.goal === 'join' || response.goal === 'leave') {
    const options = '|   Options  ';
    printOnScreenCoördinate(
      0,
      process.stdout.rows - 1,
      '\r' + '\n' + response.message.padEnd(process.stdout.columns) + '\n',
    );
    console.log('');
    printOnScreenCoördinate(process.stdout.columns - options.length, process.stdout.rows, options);
    setCursorBottomLeft();
    process.stdout.write(printUserOpenChannel() + getCurrUserInput());
  } else {
    menu(ws);
  }
}
