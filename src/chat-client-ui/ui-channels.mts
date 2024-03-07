// @author Luna Mei Baeyens
// @date 2024-02-24

import readlinePromise from 'readline/promises';
import { clearScreen, hideCursor, setCursorTopLeft, showCursor } from './ui-commands.mjs';
import type { WebSocket } from 'ws';
import { menu } from './ui-menu.mjs';
import { sendMessages } from './ui-messages.mjs';

import { createList, createMenu, type Option, type OptionList } from './ui-utils.mjs';
import { printUserOpenChannel } from '../chat-client/chat-client-send-messages.mjs';
import { addPublicKeys, flushPublicKeys, removePublicKeys, setUserOpenChannel } from '../chat-client/chat-client.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { ChannelInfoSchema, ChannelResponse, View } from '../help-functions/type-parsing/protocol-types.mjs';

export function channels(ws: WebSocket) {
  const message = 'Do you want to open, create, join or leave a channel?';
  const options: Option[] = [
    { label: ' Open channel ', action: () => void getChannelUI('open_channel', ws) },
    { label: ' Create channel ', action: () => void createChannelUI(ws) },
    { label: ' Join channel ', action: () => void joinChannelUI(ws) },
    { label: ' Leave channel ', action: () => void getChannelUI('leave_channel', ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => void menu(ws) };

  void createMenu(message, options, escape, ws);
}

function getChannelUI(action: string, ws: WebSocket) {
  const view: View = View.parse({
    view: 'channels',
    action: action,
    user: '',
    channel: '',
  });
  sendData(JSON.stringify(view), 'View', ws);
}

export function openChannelUI(list: string[], ws: WebSocket) {
  const message = 'Please select the channel you want to open:';
  const options: OptionList[] = [{ label: ' Channel ', action: (channel: string) => handleOpenChannel(channel, ws) }];
  const escape: Option = { label: 'Back to menu', action: () => channels(ws) };

  void createList(message, list, options, escape, ws);
}

function handleOpenChannel(channel: string, ws: WebSocket) {
  const channelInfo: ChannelInfoSchema = ChannelInfoSchema.parse({
    channelName: channel,
    channelID: channel,
    user: '',
    action: 'open',
  });
  sendData(JSON.stringify(channelInfo), 'ChannelInfoSchema', ws);
}

async function createChannelUI(ws: WebSocket) {
  showCursor();
  const rl = readlinePromise.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  const channelName = await rl.question('Please enter a channel name (max 20 characters): ');
  const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
    channelName: channelName,
    channelID: channelName,
    user: '',
    action: 'create',
  });
  const isEncrypted = await rl.question('Do you want to encrypt the channel? (y/n): ');
  if (isEncrypted === 'y') {
    channel.action = 'create_encrypted';
  }
  rl.close();
  clearScreen();
  sendData(JSON.stringify(channel), 'ChannelInfoSchema', ws);
}

async function joinChannelUI(ws: WebSocket) {
  showCursor();
  const rl = readlinePromise.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  const channelName = await rl.question('Please enter the name of the channel you want to join: ');
  const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
    channelName: channelName,
    channelID: channelName,
    user: '',
    action: 'join',
  });
  rl.close();
  clearScreen();
  sendData(JSON.stringify(channel), 'ChannelInfoSchema', ws);
}

export function leaveChannelUI(list: string[], ws: WebSocket) {
  const message = 'Please select the channel you want to leave:';
  const options: OptionList[] = [{ label: ' Channel ', action: (channel: string) => handleLeaveChannel(channel, ws) }];
  const escape: Option = { label: 'Back to menu', action: () => channels(ws) };

  void createList(message, list, options, escape, ws);
}

function handleLeaveChannel(channel: string, ws: WebSocket) {
  const channelInfo: ChannelInfoSchema = ChannelInfoSchema.parse({
    channelName: channel,
    channelID: channel,
    user: '',
    action: 'leave',
  });
  sendData(JSON.stringify(channelInfo), 'ChannelInfoSchema', ws);
}

export async function displayChannelMessage(response: ChannelResponse, ws: WebSocket) {
  if (response.goal === 'channel') {
    setCursorTopLeft();
    hideCursor();
    const rlPromise = readlinePromise.createInterface({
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

    await rlPromise.question('Press enter to go back to the menu\n');
    rlPromise.close();
    channels(ws);
  } else if (response.goal === 'open') {
    console.log('\r' + response.message + '\n');
    if (response.message !== undefined) {
      const tmp = response.message.split(' ').pop();
      if (tmp !== undefined && response.message.split(' ')[0] !== 'Failed') {
        setUserOpenChannel(tmp.slice(1, tmp.length - 2));

        flushPublicKeys();
        if (response.data !== undefined && response.data !== null) {
          // TODO: zod?
          const publicKeys = JSON.parse(response.data) as Map<string, string>;
          addPublicKeys(publicKeys);
        }
      }
    }
    process.stdout.write(printUserOpenChannel());
    void sendMessages(ws);
  } else if (response.goal === 'close') {
    setCursorTopLeft();
    hideCursor();
    setUserOpenChannel(undefined);
    const rlPromiseTwo = readlinePromise.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    console.log(response.message + '\n');
    await rlPromiseTwo.question('Press enter to go back to the menu\n');
    rlPromiseTwo.close();
    channels(ws);
  }
}
