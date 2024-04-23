// @author Luna Mei Baeyens
// @date 2024-02-24

import * as readline from 'readline';
import {
  clearScreen,
  hideCursor,
  printOnScreenCoördinate,
  setCursorBottomLeft,
  setCursorTopLeft,
} from './ui-commands.mjs';
import type { WebSocket } from 'ws';
import { type Option, createList, type OptionList, waitForUser } from './ui-utils.mjs';

import { InviteInfo, InviteResponse, View, ViewResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { channels } from './ui-channels.mjs';
import { handleChannelOptions } from './ui-messages.mjs';

/**
 * asks server for all the channels and friends a user has joined
 */
export function getChannelFriend(action: string, ws: WebSocket) {
  const view: View = View.parse({
    view: 'channels_friends',
    action: action,
    user: '',
    channel: '',
  });
  sendData(JSON.stringify(view), 'View', ws);
}

/**
 * lets user view all the friends and select a friend to invite
 */
export function inviteFriendUI(channel: string, list: string[], ws: WebSocket) {
  const message = 'Please select the friend you want to send an invite to:';
  const optionList: OptionList[] = [
    { label: ' Invite ', action: (friend: string) => sendNewInvite(channel, friend, ws) },
  ];
  const options: Option[] = [];
  const escape: Option = { label: 'Back to menu', action: () => handleChannelOptions(channel, ws) };

  void createList(
    message,
    'You have no friends.',
    list.filter((str) => str.startsWith('friend:')).map((str) => str.replace('friend:', '')),
    optionList,
    options,
    escape,
    ws,
  );
}

/**
 * sends invite info to the server
 */
export function sendNewInvite(channel: string, friend: string, ws: WebSocket) {
  clearScreen();
  setCursorBottomLeft();
  const invite: InviteInfo = InviteInfo.parse({
    channel: channel,
    sender: '',
    receiver: friend,
    action: 'invite',
  });
  const inviteString = JSON.stringify(invite, null);
  sendData(inviteString, 'InviteInfo', ws);
}

/**
 * asks server for all the invites a user has received
 */
export function viewAllInvites(ws: WebSocket) {
  const viewInvites: View = View.parse({
    view: 'invites',
    action: '',
    user: '',
    channel: '',
  });
  const viewInvitesString = JSON.stringify(viewInvites, null);
  sendData(viewInvitesString, 'View', ws);
}

/**
 * displays invite messages
 */
export async function displayInviteMessage(response: InviteResponse, ws: WebSocket) {
  setCursorTopLeft();
  hideCursor();
  if (!response.isSucces) {
    console.log('\r' + response.message + '\n');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    let enterPressed = false;
    let escapePressed = false;
    printOnScreenCoördinate(0, 3, 'Press enter to go back to the menu\n');
    hideCursor();
    while (!enterPressed && !escapePressed) {
      const newValues = await waitForUser(ws, rl, undefined, 0, 0, 0, 0, enterPressed, escapePressed);
      enterPressed = newValues[2];
      escapePressed = newValues[3];
    }
  }
  if (response.goal === 'invite') {
    handleChannelOptions(response.message, ws);
  } else {
    viewAllInvites(ws);
  }
}

/**
 * displays view invites messages
 */
export async function displayInviteViewMessage(response: ViewResponse, ws: WebSocket) {
  setCursorTopLeft();
  hideCursor();
  if (response.list.length === 0) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    console.log('\rYou have no invites.\n');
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
  } else {
    inviteRequests(response.list, ws);
  }
}

/**
 * lets user view all currect invite requests and select an invite to accept/remove
 */
function inviteRequests(list: string[], ws: WebSocket) {
  const message = 'You have invites for the following channels:';
  const optionList: OptionList[] = [
    { label: ' Remove ', action: (chosenItem: string) => handleInvite(chosenItem, 'remove', ws) },
    { label: ' Accept ', action: (chosenItem: string) => handleInvite(chosenItem, 'accept', ws) },
  ];
  const options: Option[] = [];
  const escape: Option = { label: ' Back to menu ', action: () => channels(ws) };

  void createList(message, '', list, optionList, options, escape, ws);
}

/**
 * handles the chosen invite and sends it to the server
 */
function handleInvite(invite: string, action: string, ws: WebSocket) {
  const acceptInvite: InviteInfo = InviteInfo.parse({
    channel: invite.split(': ')[1],
    sender: '',
    receiver: '',
    action: action,
  });
  sendData(JSON.stringify(acceptInvite), 'InviteInfo', ws);
}
