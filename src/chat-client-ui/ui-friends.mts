// @author Luna Mei, Joran Dams
// @date 2024-02-24

import * as readline from 'readline/promises';
import { hideCursor, setCursorTopLeft } from './ui-commands.mjs';
import { WebSocket } from 'ws';
import { createMenu, type Option, type OptionList, createList, createDynamicList } from './ui-utils.mjs';

import { menu } from './ui-menu.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { FriendInfo, View, FriendResponse, ViewResponse } from '../help-functions/type-parsing/protocol-types.mjs';

/**
 * friends menu
 */
export function friends(ws: WebSocket) {
  const message = 'Do you want to send or view a friend request or view friends?';
  const options: Option[] = [
    { label: ' Send request ', action: () => void viewAllUsersRequest(ws) },
    { label: ' View requests ', action: () => void viewAllRequests(ws) },
    { label: ' View friends ', action: () => void viewAllFriends(ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => void menu(ws) };

  void createMenu(message, options, escape, ws);
}

/**
 * asks the server for all the users that registered
 */
export function viewAllUsersRequest(ws: WebSocket) {
  const view: View = View.parse({
    view: 'allUsers',
    action: 'allUsers',
    user: '',
    channel: '',
  });
  sendData(JSON.stringify(view), 'View', ws);
}

/**
 * asks name of user that they want to send a friend request to and sends info to server
 */
export function sendNewFriend(list: string[], ws: WebSocket) {
  const message = 'Please type or select the user you want to send a friend request to:';
  const option: OptionList = { label: ' Friend ', action: (user: string) => handleNewFriendRequest(user, ws) };
  const escape: Option = { label: 'Back to menu', action: () => friends(ws) };

  void createDynamicList(message, list, option, escape, ws);
}

/**
 * send the name of the user of the friend request
 */
function handleNewFriendRequest(user: string, ws: WebSocket) {
  const friend: FriendInfo = FriendInfo.parse({
    sender: '',
    receiver: user,
    action: 'add',
  });
  sendData(JSON.stringify(friend), 'FriendInfo', ws);
}

/**
 * asks server for all the friend requests this user has
 */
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

/**
 * asks server for all the friends this user has
 */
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

/**
 * displays friend messages
 */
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
  friends(ws);
}

/**
 * display friend list messages
 */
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

/**
 * shows the list of friend requests and lets user select one
 */
function friendRequests(list: string[], ws: WebSocket) {
  const message = 'You have friend requests from the following users:';
  const options: OptionList[] = [
    { label: ' Remove ', action: (chosenItem: string) => handleFriendRequest(chosenItem, 'remove_request', ws) },
    { label: ' Accept ', action: (chosenItem: string) => handleFriendRequest(chosenItem, 'accept', ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => friends(ws) };

  void createList(message, list, options, escape, ws);
}

/**
 * sends the answer of the selected friend request to the server
 */
function handleFriendRequest(friend: string, action: string, ws: WebSocket) {
  const friendInfo: FriendInfo = FriendInfo.parse({
    sender: '',
    receiver: friend,
    action: action,
  });
  sendData(JSON.stringify(friendInfo), 'FriendInfo', ws);
}

/**
 * shows the list of friends and lets user remove a friend and send a private message
 */
function friendList(list: string[], ws: WebSocket) {
  const message = 'You are friends with the following users:';
  const options: OptionList[] = [
    { label: ' Remove ', action: (chosenItem: string) => handleFriend(chosenItem, 'remove', ws) },
    { label: ' Send message ', action: (chosenItem: string) => handleFriend(chosenItem, 'send_private_message', ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => friends(ws) };

  void createList(message, list, options, escape, ws);
}

/**
 * sends the name of the friend that the user wants to remove to the server
 */
function handleFriend(friend: string, action: string, ws: WebSocket) {
  const friendInfo: FriendInfo = FriendInfo.parse({
    sender: '',
    receiver: friend,
    action: action,
  });
  sendData(JSON.stringify(friendInfo), 'FriendInfo', ws);
}
