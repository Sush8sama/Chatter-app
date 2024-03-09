// @author Luna Mei Baeyens
// @date 2024-02-24

import readlinePromise from 'readline/promises';
import { clearScreen, hideCursor, setCursorTopLeft, showCursor } from './ui-commands.mjs';
import type { WebSocket } from 'ws';
import { menu } from './ui-menu.mjs';
import { sendMessages } from './ui-messages.mjs';

import { createDynamicList, createList, createMenu, type Option, type OptionList } from './ui-utils.mjs';
import { printUserOpenChannel } from '../chat-client/chat-client-send-messages.mjs';
import { addPublicKeys, flushPublicKeys, removePublicKeys, setUserOpenChannel } from '../chat-client/chat-client.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { ChannelInfoSchema, ChannelResponse, View } from '../help-functions/type-parsing/protocol-types.mjs';

/**
 * menu for channels
 */
export function channels(ws: WebSocket) {
  const message = 'Do you want to open, create, join or leave a channel?';
  const options: Option[] = [
    { label: ' Open channel ', action: () => getChannelsUI('open_channel', ws) },
    { label: ' Create channel ', action: () => void createChannelUI(ws) },
    { label: ' Join channel ', action: () => viewAllChannels(ws) },
    { label: ' Leave channel ', action: () => getChannelsUI('leave_channel', ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => void menu(ws) };

  void createMenu(message, options, escape, ws);
}

/**
 * gets all channels a user joined from the server
 */
function getChannelsUI(action: string, ws: WebSocket) {
  const view: View = View.parse({
    view: 'channels',
    action: action,
    user: '',
    channel: '',
  });
  sendData(JSON.stringify(view), 'View', ws);
}

/**
 * asks which channel the user wants to open
 */
export function openChannelUI(list: string[], ws: WebSocket) {
  const message = 'Please select the channel you want to open:';
  const options: OptionList[] = [{ label: ' Channel ', action: (channel: string) => handleOpenChannel(channel, ws) }];
  const escape: Option = { label: 'Back to menu', action: () => channels(ws) };

  void createList(message, list, options, escape, ws);
}

/**
 * sends the channel the user wants to open to the database
 */
export function handleOpenChannel(channel: string, ws: WebSocket) {
  const channelInfo: ChannelInfoSchema = ChannelInfoSchema.parse({
    channelName: channel,
    channelID: channel,
    user: '',
    action: 'open',
  });
  clearScreen();
  sendData(JSON.stringify(channelInfo), 'ChannelInfoSchema', ws);
}

/**
 * asks the name of the channel the user wants to create
 */
async function createChannelUI(ws: WebSocket) {
  showCursor();
  const rl = readlinePromise.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  const channelName = await rl.question('Please enter a channel name (max 20 characters): ');
  if (channelName === '') {
    channels(ws);
  } else {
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
}

function viewAllChannels(ws: WebSocket) {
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
  const option: OptionList = { label: ' Channel ', action: (channel: string) => handleJoinChannel(channel, ws) };
  const escape: Option = { label: 'Back to menu', action: () => channels(ws) };

  void createDynamicList(message, list, option, escape, ws);
}

/**
 * sends the name of the channel the user wants to join to the server
 */
function handleJoinChannel(channel: string, ws: WebSocket) {
  const channelInfo: ChannelInfoSchema = ChannelInfoSchema.parse({
    channelName: channel,
    channelID: channel,
    user: '',
    action: 'join',
  });
  sendData(JSON.stringify(channelInfo), 'ChannelInfoSchema', ws);
}

/**
 * asks the name of the channel the user wants to leave
 */
export function leaveChannelUI(list: string[], ws: WebSocket) {
  const message = 'Please select the channel you want to leave:';
  const options: OptionList[] = [{ label: ' Channel ', action: (channel: string) => handleLeaveChannel(channel, ws) }];
  const escape: Option = { label: 'Back to menu', action: () => channels(ws) };

  void createList(message, list, options, escape, ws);
}

/**
 * sends the name of the channel the user wants to leave to the database
 */
function handleLeaveChannel(channel: string, ws: WebSocket) {
  const channelInfo: ChannelInfoSchema = ChannelInfoSchema.parse({
    channelName: channel,
    channelID: channel,
    user: '',
    action: 'leave',
  });
  sendData(JSON.stringify(channelInfo), 'ChannelInfoSchema', ws);
}

/**
 * displays the success or failure message and brings user to a new screen or gives a list of channels
 */
export async function displayChannelMessage(response: ChannelResponse, ws: WebSocket) {
  if (response.goal === 'channel' || response.goal === 'close') {
    setCursorTopLeft();
    hideCursor();
    setUserOpenChannel(undefined);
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
  }
  if (response.goal === 'open') {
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
  }
}
