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
import { FriendInfo, View, FriendResponse, ViewResponse } from '../type-parsing/protocol-types.mjs';
import { sendData } from '../type-parsing/data-parser.mjs';
import { menu } from './ui-menu.mjs';

let currChoiceLR = 0;
let currChoiceUD = 0;
let enterPressed = false;

export async function friends(ws: WebSocket) {
  const optionsLRChannel = 2;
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
      'friends',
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
  enterPressed = false;
}

/**
 * Prints home screen.
 */
function print() {
  const welcomeMessage = 'Do you want to send or view a friend request or view friends?';
  let send_request = ' Send request ';
  let view_requests = ' View requests ';
  let view_friends = ' View friends ';
  let back = ' Back to menu ';

  clearScreen();
  setCursorTopLeft();

  const middleRow = Math.floor(process.stdout.rows / 2);
  const middleColumn = Math.floor(process.stdout.columns / 2);
  const fourColumns = Math.floor(process.stdout.columns / 4);

  const messageXPos = Math.max(0, middleColumn - Math.floor(welcomeMessage.length / 2));
  const sendRequestXPos = Math.max(0, fourColumns - Math.floor(send_request.length / 2));
  const viewRequestsXPoS = Math.max(0, 2 * fourColumns - Math.floor(view_requests.length / 2));
  const viewFriendsXPoS = Math.max(0, 3 * fourColumns - Math.floor(view_friends.length / 2));
  const backXPos = Math.max(0, middleColumn - Math.floor(back.length / 2 + 1));

  const messageYPos = Math.max(0, middleRow - 4);
  const sendRequestYPos = Math.min(process.stdout.rows - 2, middleRow + 3);
  const viewRequestsYPoS = Math.min(process.stdout.rows - 2, middleRow + 3);
  const viewFriendsYPoS = Math.min(process.stdout.rows - 2, middleRow + 3);
  const backYPos = process.stdout.rows - 1;

  if (currChoiceUD === 1) {
    back = textWithBackgroundInColor(back, 'grey');
  } else if (currChoiceLR === 0) {
    send_request = textWithBackgroundInColor(send_request, 'grey');
  } else if (currChoiceLR === 1) {
    view_requests = textWithBackgroundInColor(view_requests, 'grey');
  } else if (currChoiceLR === 2) {
    view_friends = textWithBackgroundInColor(view_friends, 'grey');
  }

  printOnScreenCoördinate(messageXPos, messageYPos, getBoldMessage(welcomeMessage));
  printOnScreenCoördinate(sendRequestXPos, sendRequestYPos, send_request);
  printOnScreenCoördinate(viewRequestsXPoS, viewRequestsYPoS, view_requests);
  printOnScreenCoördinate(viewFriendsXPoS, viewFriendsYPoS, view_friends);
  printOnScreenCoördinate(backXPos, backYPos, back);
  setCursorBottomLeft();
}

export async function sendNewFriend(ws: WebSocket) {
  showCursor();
  const rl = readlinePromise.createInterface({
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
    user: '',
    channel: '',
  });
  const viewFriendRequestString = JSON.stringify(viewFriendRequests, null);
  sendData(viewFriendRequestString, 'View', ws);
}

export function viewAllFriends(ws: WebSocket) {
  const viewFriends: View = View.parse({
    view: 'friends',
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
  const rlPromise = readlinePromise.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  await rlPromise.question('Press enter to go back to the menu\n');
  rlPromise.close();
  void menu(ws);
}

export async function displayFriendViewMessage(response: ViewResponse, ws: WebSocket) {
  setCursorTopLeft();
  hideCursor();
  if (response.view === 'friends') {
    if (response.list.length === 0) {
      console.log('\rYou have no friends.');
    } else {
      console.log('\rYou are friends with the following users:');
      for (const channel of response.list) {
        console.log(' - ' + channel);
      }
    }
  } else if (response.view === 'friend_requests') {
    const optionsLRChannel = 1;
    const optionsUDChannel = response.list.length;
    currChoiceLR = 0;
    currChoiceUD = 0;
    enterPressed = false;
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });

    print_requests(response.list);
    hideCursor();

    while (!enterPressed) {
      const newValues = await waitForUser(
        ws,
        rl,
        'friends',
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
        print_requests(response.list);
      }
    }
    enterPressed = false;
  }
}

function print_requests(users: string[]) {
  const welcomeMessage = 'You have friend requests from the following users:';

  let back = ' Back to menu ';

  clearScreen();
  setCursorTopLeft();

  const sixteenRow = Math.floor(process.stdout.rows / 16);
  const middleColumn = Math.floor(process.stdout.columns / 2);
  const fourColumns = Math.floor(process.stdout.columns / 4);

  const messageXPos = Math.max(0, middleColumn - Math.floor(welcomeMessage.length / 2));
  const senderXPos = 0;

  const backXPos = Math.max(0, middleColumn - Math.floor(back.length / 2 + 1));

  const messageYPos = Math.min(process.stdout.rows - 2, sixteenRow);
  const backYPos = process.stdout.rows - 1;

  printOnScreenCoördinate(messageXPos, messageYPos, getBoldMessage(welcomeMessage));

  let option = 0;

  for (const user of users) {
    let accept_request = ' Accept ';
    let remove_request = ' Remove ';
    const acceptXPoS = Math.max(0, 2 * fourColumns - Math.floor(accept_request.length / 2));
    const removeXPoS = Math.max(0, 3 * fourColumns - Math.floor(remove_request.length / 2));

    const sendMessage = user;

    const Ypos = Math.min((option + 2) * sixteenRow);

    console.log(currChoiceLR);

    if (currChoiceUD === option) {
      if (currChoiceLR === 0) {
        accept_request = textWithBackgroundInColor(accept_request, 'grey');
      } else {
        remove_request = textWithBackgroundInColor(remove_request, 'grey');
      }
    }

    printOnScreenCoördinate(senderXPos, Ypos, sendMessage);
    printOnScreenCoördinate(acceptXPoS, Ypos, accept_request);
    printOnScreenCoördinate(removeXPoS, Ypos, remove_request);

    option += 1;
  }

  if (currChoiceUD === users.length) {
    back = textWithBackgroundInColor(back, 'grey');
  }

  printOnScreenCoördinate(backXPos, backYPos, back);

  setCursorBottomLeft();
}

export async function displayRequestMessage(response: FriendResponse, ws: WebSocket) {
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
  void friends(ws);
}
