// @author Luna Mei Baeyens
// @date 2024-02-24

import * as readline from 'readline';
import {
  clearScreen,
  getBoldMessage,
  hideCursor,
  printOnScreenCoördinate,
  setCursorBottomLeft,
  setCursorTopLeft,
  textWithBackgroundInColor,
} from './ui-commands.mjs';
import type { WebSocket } from 'ws';
import { waitForUser } from './click-and-select-commands.mjs';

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

export async function sendNewInvite(ws: WebSocket) {}

export function viewAllInvites(ws: WebSocket) {}
