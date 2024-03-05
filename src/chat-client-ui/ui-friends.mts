// @author Luna Mei, Joran Dams
// @date 2024-02-24

import * as readline from 'readline/promises';
import { clearScreen, hideCursor, setCursorBottomLeft, setCursorTopLeft, showCursor } from './ui-commands.mjs';
import type { WebSocket } from 'ws';
import { createMenu, type Option, type OptionList, createList } from './ui-utils.mjs';

import { menu } from './ui-menu.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { FriendInfo, View, FriendResponse, ViewResponse } from '../help-functions/type-parsing/protocol-types.mjs';

export function friends(ws: WebSocket) {
  const message = 'Do you want to send or view a friend request or view friends?';
  const options: Option[] = [
    { label: ' Send request ', action: () => void sendNewFriend(ws) },
    { label: ' View requests ', action: () => void viewAllRequests(ws) },
    { label: ' View friends ', action: () => void viewAllFriends(ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => void menu(ws) };

  void createMenu(message, options, escape, ws);
}

export async function sendNewFriend(ws: WebSocket) {
  showCursor();
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  clearScreen();
  setCursorTopLeft();
  const friendName = await rl.question('Please enter the name of user you want to send a friend request to: ');
  const friend: FriendInfo = FriendInfo.parse({
    sender: '',
    receiver: friendName,
    action: 'add',
  });
  rl.close();
  clearScreen();
  setCursorBottomLeft();
  sendData(JSON.stringify(friend), 'FriendInfo', ws);
}

export function viewAllRequests(ws: WebSocket) {
  const viewFriendRequests: View = View.parse({
    view: 'friend_requests',
    action: '',
    user: '',
    channel: '',
  });
  const viewFriendRequestString = JSON.stringify(viewFriendRequests, null);
  sendData(viewFriendRequestString, 'View', ws);
}

export function viewAllFriends(ws: WebSocket) {
  const viewFriends: View = View.parse({
    view: 'friends',
    action: '',
    user: '',
    channel: '',
  });
  const viewFriendsString = JSON.stringify(viewFriends, null);
  sendData(viewFriendsString, 'View', ws);
}

export async function displayFriendMessage(response: FriendResponse, ws: WebSocket) {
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
  menu(ws);
}

export async function displayFriendViewMessage(response: ViewResponse, ws: WebSocket) {
  setCursorTopLeft();
  hideCursor();
  if (response.view === 'friends') {
    if (response.list.length === 0) {
      const rlPromise = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        terminal: true,
      });
      console.log('\rYou have no friends.\n');
      await rlPromise.question('Press enter to go back to the menu\n');
      rlPromise.close();
      friends(ws);
    } else {
      friendList(response.list, ws);
    }
  } else if (response.view === 'friend_requests') {
    if (response.list.length === 0) {
      const rlPromise = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        terminal: true,
      });
      console.log('\rYou have no friend requests.\n');
      await rlPromise.question('Press enter to go back to the menu\n');
      rlPromise.close();
      friends(ws);
    } else {
      friendRequests(response.list, ws);
    }
  }
}

function friendRequests(list: string[], ws: WebSocket) {
  const message = 'You have friend requests from the following users:';
  const options: OptionList[] = [
    { label: ' Remove ', action: (chosenItem: string) => handleFriendRequest(chosenItem, 'remove_request', ws) },
    { label: ' Accept ', action: (chosenItem: string) => handleFriendRequest(chosenItem, 'accept', ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => friends(ws) };

  void createList(message, list, options, escape, ws);
}

function handleFriendRequest(friend: string, action: string, ws: WebSocket) {
  const friendInfo: FriendInfo = FriendInfo.parse({
    sender: '',
    receiver: friend,
    action: action,
  });
  sendData(JSON.stringify(friendInfo), 'FriendInfo', ws);
}

function friendList(list: string[], ws: WebSocket) {
  const message = 'You are friends with the following users:';
  const options: OptionList[] = [
    { label: ' Remove ', action: (chosenItem: string) => handleFriend(chosenItem, 'remove', ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => friends(ws) };

  void createList(message, list, options, escape, ws);
}

function handleFriend(friend: string, action: string, ws: WebSocket) {
  const friendInfo: FriendInfo = FriendInfo.parse({
    sender: '',
    receiver: friend,
    action: action,
  });
  sendData(JSON.stringify(friendInfo), 'FriendInfo', ws);
}
