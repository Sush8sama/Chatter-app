// @author Luna Mei Baeyens
// @date 2024-02-24

import * as readline from 'readline';
import readlinePromise from 'readline/promises';
import {
  clearScreen,
  getBoldMessage,
  hideCursor,
  printOnScreenCoördinate,
  setCursorBottomLeft,
  setCursorTopLeft,
  showCursor,
  textWithBackgroundInColor,
} from './ui-commands.mjs';
import type { WebSocket } from 'ws';
import { waitForUser } from './click-and-select-commands.mjs';
import { menu } from './ui-menu.mjs';
import { sendMessages } from './ui-messages.mjs';
import { printUserOpenChannel } from '../chat-client/chat-client-send-messages.mjs';
import { setUserOpenChannel } from '../chat-client/chat-client.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { ChannelInfoSchema, ChannelResponse } from '../help-functions/type-parsing/protocol-types.mjs';

let currChoiceLR = 0;
let currChoiceUD = 0;
let enterPressed = false;

export async function channels(ws: WebSocket) {
  const optionsLRChannel = 3;
  const optionsUDChannel = 1;
  currChoiceLR = 0;
  currChoiceUD = 0;
  enterPressed = false;
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });

  print();
  hideCursor();

  while (!enterPressed) {
    const newValues = await waitForUser(
      ws,
      rl,
      'channels',
      currChoiceLR,
      currChoiceUD,
      optionsLRChannel,
      optionsUDChannel,
      enterPressed,
    );
    currChoiceLR = newValues[0];
    currChoiceUD = newValues[1];
    enterPressed = newValues[2];
    if (!enterPressed) {
      print();
    }
  }
  rl.close();
  enterPressed = false;
}

/**
 * Prints home screen.
 */
function print() {
  const welcomeMessage = 'Do you want to open, create, join or leave a channel?';
  let openChannel = ' Open channel ';
  let createChannel = ' Create channel ';
  let joinChannel = ' Join channel ';
  let leaveChannel = ' Leave channel ';
  let back = ' Back to menu ';

  clearScreen();
  setCursorTopLeft();

  const middleRow = Math.floor(process.stdout.rows / 2);
  const middleColumn = Math.floor(process.stdout.columns / 2);
  const fiveColumns = Math.floor(process.stdout.columns / 5);

  const messageXPos = Math.max(0, middleColumn - Math.floor(welcomeMessage.length / 2));
  const openChannelXPos = Math.max(0, fiveColumns - Math.floor(openChannel.length / 2));
  const createChannelXPoS = Math.max(0, 2 * fiveColumns - Math.floor(createChannel.length / 2));
  const joinChannelXPos = Math.max(0, 3 * fiveColumns - Math.floor(joinChannel.length / 2));
  const leaveChannelXPos = Math.max(0, 4 * fiveColumns - Math.floor(leaveChannel.length / 2));
  const backXPos = Math.max(0, middleColumn - Math.floor(back.length / 2 + 1));

  const messageYPos = Math.max(0, middleRow - 4);
  const openChannelYPos = Math.min(process.stdout.rows - 2, middleRow + 3);
  const createChannelYPoS = Math.min(process.stdout.rows - 2, middleRow + 3);
  const joinChannelYPos = Math.min(process.stdout.rows - 2, middleRow + 3);
  const leaveChannelYPos = Math.min(process.stdout.rows - 2, middleRow + 3);
  const backYPos = process.stdout.rows - 1;

  if (currChoiceUD === 1) {
    back = textWithBackgroundInColor(back, 'grey');
  } else if (currChoiceLR === 0) {
    openChannel = textWithBackgroundInColor(openChannel, 'grey');
  } else if (currChoiceLR === 1) {
    createChannel = textWithBackgroundInColor(createChannel, 'grey');
  } else if (currChoiceLR === 2) {
    joinChannel = textWithBackgroundInColor(joinChannel, 'grey');
  } else if (currChoiceLR === 3) {
    leaveChannel = textWithBackgroundInColor(leaveChannel, 'grey');
  }

  printOnScreenCoördinate(messageXPos, messageYPos, getBoldMessage(welcomeMessage));
  printOnScreenCoördinate(openChannelXPos, openChannelYPos, openChannel);
  printOnScreenCoördinate(createChannelXPoS, createChannelYPoS, createChannel);
  printOnScreenCoördinate(joinChannelXPos, joinChannelYPos, joinChannel);
  printOnScreenCoördinate(leaveChannelXPos, leaveChannelYPos, leaveChannel);
  printOnScreenCoördinate(backXPos, backYPos, back);
  setCursorBottomLeft();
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
    void menu(ws);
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
    void channels(ws);
  }
}
