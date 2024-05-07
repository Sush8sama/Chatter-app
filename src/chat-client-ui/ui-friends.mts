// @author Luna Mei, Joran Dams
// @date 2024-02-24

import { clearScreen, hideCursor, printOnScreenCoördinate, setCursorTopLeft } from './ui-commands.mjs';
import { WebSocket } from 'ws';
import {
  type Option,
  type OptionList,
  createList,
  createDynamicList,
  createAsyncReadline,
  setCurrentPage,
  waitForUser,
  possiblePages,
} from './ui-utils.mjs';
import { menu } from './ui-menu.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { FriendInfo, View, FriendResponse, ViewResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import { help } from './ui-help.mjs';

/**
 * friends menu
 */
export function friends(list: string[], ws: WebSocket) {
  setCurrentPage(possiblePages.FRIENDS);
  const msg = 'FRIENDS MENU';
  const emptyListMsg = 'You have no friends.';
  const optionsList: OptionList[] = [
    { label: ' Remove ', action: (chosenItem: string) => handleFriend(chosenItem, 'remove', ws) },
    { label: ' Send message ', action: (chosenItem: string) => handleFriend(chosenItem, 'send_private_message', ws) },
  ];
  const options: Option[] = [
    { label: ' Add ', action: () => void viewAllUsersRequest(ws) },
    { label: ' Requests ', action: () => void viewAllRequests(ws) },
    { label: ' Help ', action: () => void help('', 'friends', ws) },
  ];
  const escape: Option = { label: ' Back to menu ', action: () => void menu(ws) };

  void createList(msg, emptyListMsg, list, optionsList, options, escape, ws);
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
  const emptyListMsg = 'There are no users that match your current input.';
  const option: OptionList = { label: ' Friend ', action: (user: string) => handleNewFriendRequest(user, ws) };
  const escape: Option = { label: 'Back to menu', action: () => viewAllFriends(ws) };

  void createDynamicList(message, emptyListMsg, list, option, escape, ws);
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
  if (!response.isSucces) {
    setCursorTopLeft();
    hideCursor();
    printOnScreenCoördinate(0, 0, '\r' + response.message + '\n');
    await createAsyncReadline().question('Press enter to go back to the menu\n');
  }
  viewAllFriends(ws);
}

/**
 * display friend list messages
 */
export async function displayFriendViewMessage(response: ViewResponse, ws: WebSocket) {
  setCursorTopLeft();
  hideCursor();
  if (response.view === 'friends') {
    friends(response.list, ws);
  } else if (response.view === 'friend_requests') {
    if (response.list.length === 0) {
      clearScreen();
      const rl = createAsyncReadline();
      console.log('\rYou have no friend requests.\n');
      let enterPressed = false;
      let escapePressed = false;
      printOnScreenCoördinate(0, 3, 'Press enter to go back to the menu\n');
      hideCursor();
      while (!enterPressed && !escapePressed) {
        const newValues = await waitForUser(ws, rl, undefined, 0, 0, 0, 0, enterPressed, escapePressed);
        enterPressed = newValues[2];
        escapePressed = newValues[3];
      }
      viewAllFriends(ws);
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
  const optionList: OptionList[] = [
    { label: ' Remove ', action: (chosenItem: string) => handleFriendRequest(chosenItem, 'remove_request', ws) },
    { label: ' Accept ', action: (chosenItem: string) => handleFriendRequest(chosenItem, 'accept', ws) },
  ];
  const options: Option[] = [];
  const escape: Option = { label: ' Back to menu ', action: () => viewAllFriends(ws) };

  void createList(message, '', list, optionList, options, escape, ws);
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
