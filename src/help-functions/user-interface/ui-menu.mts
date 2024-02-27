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

export async function menu(ws: WebSocket) {
  const optionsLR = 2;
  const optionsUD = 1;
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
    const newValues = await waitForUser(ws, rl, 'menu', currChoiceLR, currChoiceUD, optionsLR, optionsUD, enterPressed);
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
  const welcomeMenuMessage = 'Welcome in the menu, please choose an option.';
  let channels = ' Channels ';
  let friends = ' Friends ';
  let logout = ' Logout ';
  let invites = ' Invites ';

  clearScreen();
  setCursorTopLeft();

  const middleRow = Math.floor(process.stdout.rows / 2);
  const middleColumn = Math.floor(process.stdout.columns / 2);
  const fourColumns = Math.floor(process.stdout.columns / 4);

  const channelsXPos = Math.max(0, fourColumns - Math.floor(channels.length / 2));
  const friendsXPoS = Math.max(0, 2 * fourColumns - Math.floor(friends.length / 2));
  const invitesXPos = Math.max(0, 3 * fourColumns - Math.floor(invites.length / 2));
  const logoutXPos = Math.max(0, middleColumn - Math.floor(logout.length / 2 + 1));

  const channelsYPos = Math.min(process.stdout.rows - 2, middleRow + 3);
  const friendsYPoS = Math.min(process.stdout.rows - 2, middleRow + 3);
  const invitesYPos = Math.min(process.stdout.rows - 2, middleRow + 3);
  const logoutYPos = process.stdout.rows - 1;

  if (currChoiceUD === 1) {
    logout = textWithBackgroundInColor(logout, 'grey');
  } else if (currChoiceLR === 0) {
    channels = textWithBackgroundInColor(channels, 'grey');
  } else if (currChoiceLR === 1) {
    friends = textWithBackgroundInColor(friends, 'grey');
  } else if (currChoiceLR === 2) {
    invites = textWithBackgroundInColor(invites, 'grey');
  }

  printOnScreenCoördinate(
    Math.max(0, middleColumn - Math.floor(welcomeMenuMessage.length / 2)),
    Math.max(0, middleRow - 4),
    getBoldMessage(welcomeMenuMessage),
  );
  printOnScreenCoördinate(channelsXPos, channelsYPos, channels);
  printOnScreenCoördinate(friendsXPoS, friendsYPoS, friends);
  printOnScreenCoördinate(invitesXPos, invitesYPos, invites);
  printOnScreenCoördinate(logoutXPos, logoutYPos, logout);
  setCursorBottomLeft();
}
