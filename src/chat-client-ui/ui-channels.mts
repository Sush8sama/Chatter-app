// @author Luna Mei Baeyens
// @date 2024-02-24

import readlinePromise from 'readline/promises';
import { clearScreen, hideCursor, setCursorBottomLeft, setCursorTopLeft, showCursor } from './ui-commands.mjs';
import type { WebSocket } from 'ws';
import { menu } from './ui-menu.mjs';
import { sendMessages } from './ui-messages.mjs';

import { createMenu, type Option } from './ui-utils.mjs';
import { printUserOpenChannel } from '../chat-client/chat-client-send-messages.mjs';
import { setUserOpenChannel } from '../chat-client/chat-client.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { ChannelInfoSchema, ChannelResponse } from '../help-functions/type-parsing/protocol-types.mjs';

export function channels(ws: WebSocket) {
  const message = 'Do you want to open, create, join or leave a channel?';
  const options: Option[] = [
    { label: ' Open channel ', action: () => void openNewChannel(ws) },
    { label: ' Create channel ', action: () => void createNewChannel(ws) },
    { label: ' Join channel ', action: () => void joinNewChannel(ws) },
    { label: ' Leave channel ', action: () => void leaveNewChannel(ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => void menu(ws) };

  void createMenu(message, options, escape, ws);
}

export async function openNewChannel(ws: WebSocket) {
  showCursor();
  const rl = readlinePromise.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  const channelName = await rl.question('Please enter the name of the channel you want to open: ');
  const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
    channelName: channelName,
    channelID: channelName,
    user: '',
    action: 'open',
  });
  rl.close();
  clearScreen();
  setCursorBottomLeft();
  sendData(JSON.stringify(channel), 'ChannelInfoSchema', ws);
}

export async function createNewChannel(ws: WebSocket) {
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
  rl.close();
  clearScreen();
  sendData(JSON.stringify(channel), 'ChannelInfoSchema', ws);
}

export async function joinNewChannel(ws: WebSocket) {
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

export async function leaveNewChannel(ws: WebSocket) {
  showCursor();
  const rl = readlinePromise.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  const channelName = await rl.question('Please enter the name of the channel you want to leave: ');
  const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
    channelName: channelName,
    channelID: channelName,
    user: '',
    action: 'leave',
  });
  rl.close();
  clearScreen();
  sendData(JSON.stringify(channel), 'ChannelInfoSchema', ws);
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
    await rlPromise.question('Press enter to go back to the menu\n');
    rlPromise.close();
    menu(ws);
  } else if (response.goal === 'open') {
    console.log('\r' + response.message + '\n');
    if (response.message !== undefined) {
      const tmp = response.message.split(' ').pop();
      if (tmp !== undefined && response.message.split(' ')[0] !== 'Failed') {
        setUserOpenChannel(tmp.slice(1, tmp.length - 2));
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
