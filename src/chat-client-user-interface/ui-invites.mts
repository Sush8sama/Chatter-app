// @author Luna Mei Baeyens
// @date 2024-02-24

import * as readline from 'readline';
import * as readlinePromise from 'readline/promises';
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
import { InviteInfo, InviteResponse, View, ViewResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { menu } from './ui-menu.mjs';

let currChoiceLR = 0;
let currChoiceUD = 0;
let enterPressed = false;

export async function invites(ws: WebSocket) {
  const optionsLRChannel = 1;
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
      'invites',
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
  const welcomeMessage = 'Do you want to send an invite or view current invites?';
  let send_invite = ' Send invite ';
  let view_invites = ' View invites ';
  let back = ' Back to menu ';

  clearScreen();
  setCursorTopLeft();

  const middleRow = Math.floor(process.stdout.rows / 2);
  const middleColumn = Math.floor(process.stdout.columns / 2);
  const threeColumns = Math.floor(process.stdout.columns / 3);

  const messageXPos = Math.max(0, middleColumn - Math.floor(welcomeMessage.length / 2));
  const sendInviteXPos = Math.max(0, threeColumns - Math.floor(send_invite.length / 2));
  const viewInvitesXPoS = Math.max(0, 2 * threeColumns - Math.floor(view_invites.length / 2));
  const backXPos = Math.max(0, middleColumn - Math.floor(back.length / 2 + 1));

  const messageYPos = Math.max(0, middleRow - 4);
  const sendInviteYPos = Math.min(process.stdout.rows - 2, middleRow + 3);
  const viewInvitesYPoS = Math.min(process.stdout.rows - 2, middleRow + 3);
  const backYPos = process.stdout.rows - 1;

  if (currChoiceUD === 1) {
    back = textWithBackgroundInColor(back, 'grey');
  } else if (currChoiceLR === 0) {
    send_invite = textWithBackgroundInColor(send_invite, 'grey');
  } else if (currChoiceLR === 1) {
    view_invites = textWithBackgroundInColor(view_invites, 'grey');
  }

  printOnScreenCoördinate(messageXPos, messageYPos, getBoldMessage(welcomeMessage));
  printOnScreenCoördinate(sendInviteXPos, sendInviteYPos, send_invite);
  printOnScreenCoördinate(viewInvitesXPoS, viewInvitesYPoS, view_invites);
  printOnScreenCoördinate(backXPos, backYPos, back);
  setCursorBottomLeft();
}

export async function sendNewInvite(ws: WebSocket) {
  showCursor();
  const rl = readlinePromise.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  clearScreen();
  setCursorTopLeft();
  const inviteChannelName = await rl.question('Please enter the name of channel: ');
  const inviteFriendName = await rl.question('Please enter the name of user you want to send an invite to: ');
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
  const rlPromise = readlinePromise.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  await rlPromise.question('Press enter to go back to the menu\n');
  rlPromise.close();
  void invites(ws);
}

export async function displayInviteViewMessage(response: ViewResponse, ws: WebSocket) {
  setCursorTopLeft();
  hideCursor();
  if (response.list.length === 0) {
    const rlPromise = readlinePromise.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    console.log('\rYou have no invites.\n');
    await rlPromise.question('Press enter to go back to the menu\n');
    rlPromise.close();
    void menu(ws);
  } else {
    void inviteRequests(response.list, ws);
  }
}

async function inviteRequests(list: string[], ws: WebSocket) {
  const optionsLRChannel = 1;
  const optionsUDChannel = list.length;
  currChoiceLR = 0;
  currChoiceUD = 0;
  enterPressed = false;

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });

  print_requests(list);
  hideCursor();

  while (!enterPressed) {
    const newValues = await waitForUser(
      ws,
      rl,
      'invite_request',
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
      print_requests(list);
    }
  }
  if (currChoiceUD === list.length) {
    void menu(ws);
  }
  const invite = list[currChoiceUD];
  if (invite !== undefined) {
    clearScreen();
    setCursorTopLeft();
    if (currChoiceLR === 0) {
      const acceptInvite: InviteInfo = InviteInfo.parse({
        channel: invite.split(': ')[1],
        sender: '',
        receiver: '',
        action: 'accept',
      });
      sendData(JSON.stringify(acceptInvite), 'InviteInfo', ws);
    } else {
      const removeInvite: InviteInfo = InviteInfo.parse({
        channel: invite.split(': ')[1],
        sender: '',
        receiver: '',
        action: 'remove',
      });
      sendData(JSON.stringify(removeInvite), 'InviteInfo', ws);
    }
  }
  enterPressed = false;
}

function print_requests(users: string[]) {
  const welcomeMessage = 'You have invites for the following channels:';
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
    const acceptXPoS = Math.max(0, 3 * fourColumns - Math.floor(accept_request.length / 2));
    const removeXPoS = Math.max(0, 4 * fourColumns - remove_request.length);
    const sendMessage = user;
    const Ypos = Math.min((option + 2) * sixteenRow + 1);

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
