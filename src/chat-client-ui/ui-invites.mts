// @author Luna Mei Baeyens
// @date 2024-02-24

import * as readline from 'readline/promises';
import { clearScreen, hideCursor, setCursorBottomLeft, setCursorTopLeft } from './ui-commands.mjs';
import type { WebSocket } from 'ws';
import { createMenu, type Option, createList, type OptionList } from './ui-utils.mjs';

import { menu } from './ui-menu.mjs';
import { InviteInfo, InviteResponse, View, ViewResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';

/**
 * invites menu
 */
export function invites(ws: WebSocket) {
  const message = 'Do you want to send an invite or view current invites?';
  const options: Option[] = [
    { label: ' Send invite ', action: () => getChannelFriend('invite', ws) },
    { label: ' View invites ', action: () => void viewAllInvites(ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => menu(ws) };

  void createMenu(message, options, escape, ws);
}

/**
 * asks server for all the channels and friends a user has joined
 */
function getChannelFriend(action: string, ws: WebSocket) {
  const view: View = View.parse({
    view: 'channels_friends',
    action: action,
    user: '',
    channel: '',
  });
  sendData(JSON.stringify(view), 'View', ws);
}

/**
 * lets user view all the channels and select one to invite a friend to
 */
export function inviteChannelUI(list: string[], ws: WebSocket) {
  const message = 'Please select the channel:';
  const options: OptionList[] = [{ label: ' Invite ', action: (channel: string) => inviteFriendUI(channel, list, ws) }];
  const escape: Option = { label: 'Back to menu', action: () => invites(ws) };

  void createList(
    message,
    list.filter((str) => str.startsWith('channel:')).map((str) => str.replace('channel:', '')),
    options,
    escape,
    ws,
  );
}

/**
 * lets user view all the friends and select a friend to invite
 */
export function inviteFriendUI(channel: string, list: string[], ws: WebSocket) {
  const message = 'Please select the user you want to send an invite to:';
  const options: OptionList[] = [{ label: ' Invite ', action: (friend: string) => sendNewInvite(channel, friend, ws) }];
  const escape: Option = { label: 'Back to menu', action: () => invites(ws) };

  void createList(
    message,
    list.filter((str) => str.startsWith('friend:')).map((str) => str.replace('friend:', '')),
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

/**
 * displays view invites messages
 */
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

/**
 * lets user view all currect invite requests and select an invite to accept/remove
 */
function inviteRequests(list: string[], ws: WebSocket) {
  const message = 'You have invites for the following channels:';
  const options: OptionList[] = [
    { label: ' Remove ', action: (chosenItem: string) => handleInvite(chosenItem, 'remove', ws) },
    { label: ' Accept ', action: (chosenItem: string) => handleInvite(chosenItem, 'accept', ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => invites(ws) };

  void createList(message, list, options, escape, ws);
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
