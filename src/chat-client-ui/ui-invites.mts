// @author Luna Mei Baeyens
// @date 2024-02-24

import * as readline from 'readline/promises';
import { clearScreen, hideCursor, setCursorBottomLeft, setCursorTopLeft, showCursor } from './ui-commands.mjs';
import type { WebSocket } from 'ws';
import { createMenu, type Option, createList, type OptionList } from './ui-utils.mjs';

import { menu } from './ui-menu.mjs';
import { InviteInfo, InviteResponse, View, ViewResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';

export function invites(ws: WebSocket) {
  const message = 'Do you want to send an invite or view current invites?';
  const options: Option[] = [
    { label: ' Send invite ', action: () => void sendNewInvite(ws) },
    { label: ' View invites ', action: () => void viewAllInvites(ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => menu(ws) };

  void createMenu(message, options, escape, ws);
}

export async function sendNewInvite(ws: WebSocket) {
  showCursor();
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  clearScreen();
  setCursorTopLeft();
  const inviteFriendName = await rl.question('Please enter the name of user you want to send an invite to: ');
  const inviteChannelName = await rl.question('Please enter the name of channel: ');
  rl.close();
  clearScreen();
  setCursorBottomLeft();
  const invite: InviteInfo = InviteInfo.parse({
    channel: inviteChannelName,
    sender: '',
    receiver: inviteFriendName,
    action: 'invite',
  });
  const inviteString = JSON.stringify(invite, null);
  sendData(inviteString, 'InviteInfo', ws);
}

export function viewAllInvites(ws: WebSocket) {
  const viewInvites: View = View.parse({
    view: 'invites',
    user: '',
    channel: '',
  });
  const viewInvitesString = JSON.stringify(viewInvites, null);
  sendData(viewInvitesString, 'View', ws);
}

export async function displayInviteMessage(response: InviteResponse, ws: WebSocket) {
  setCursorTopLeft();
  hideCursor();
  console.log('\r' + response.message + '\n');
  const rlPromise = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  await rlPromise.question('Press enter to go back to the menu\n');
  rlPromise.close();
  invites(ws);
}

export async function displayInviteViewMessage(response: ViewResponse, ws: WebSocket) {
  setCursorTopLeft();
  hideCursor();
  if (response.list.length === 0) {
    const rlPromise = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    console.log('\rYou have no invites.\n');
    await rlPromise.question('Press enter to go back to the menu\n');
    rlPromise.close();
    invites(ws);
  } else {
    inviteRequests(response.list, ws);
  }
}

function inviteRequests(list: string[], ws: WebSocket) {
  const message = 'You have invites for the following channels:';
  const options: OptionList[] = [
    { label: ' Remove ', action: (chosenItem: string) => handleInvite(chosenItem, 'remove', ws) },
    { label: ' Accept ', action: (chosenItem: string) => handleInvite(chosenItem, 'accept', ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => invites(ws) };

  void createList(message, list, options, escape, ws);
}

function handleInvite(invite: string, action: string, ws: WebSocket) {
  const acceptInvite: InviteInfo = InviteInfo.parse({
    channel: invite.split(': ')[1],
    sender: '',
    receiver: '',
    action: action,
  });
  sendData(JSON.stringify(acceptInvite), 'InviteInfo', ws);
}
