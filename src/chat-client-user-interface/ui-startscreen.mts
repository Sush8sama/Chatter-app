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
  textWithBackgroundInColor,
} from './ui-commands.mjs';
import type { WebSocket } from 'ws';
import { waitForUser } from './click-and-select-commands.mjs';
import { enableMessaging } from '../chat-client/chat-client.mjs';
import type { LoginResponse } from '../help-functions/type-parsing/protocol-types.mjs';

let currChoiceLR = 0;
let currChoiceUD = 0;
let enterPressed = false;

export async function startScreen(ws: WebSocket) {
  const optionsLR = 1;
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

  // Keep calling waitForUser until enter is pressed
  while (!enterPressed) {
    const newValues = await waitForUser(
      ws,
      rl,
      'startscreen',
      currChoiceLR,
      currChoiceUD,
      optionsLR,
      optionsUD,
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
  const message = 'Welcome to the Team 07 Chat App!';
  const optionMessage = 'Do you want to log in or register?';
  let login = ' Login ';
  let register = ' Register ';
  let exit = ' Exit ';

  clearScreen();
  setCursorTopLeft();

  const horizontalPaddingWelcome = Math.max(0, Math.floor((process.stdout.columns - message.length) / 2));
  const horizontalPaddingOption = Math.max(0, Math.floor((process.stdout.columns - optionMessage.length) / 2));

  const threeColumns = Math.max(0, Math.floor(process.stdout.columns / 3));
  const verticalPadding = Math.floor(process.stdout.rows / 2);
  const spacesWelcome = ' '.repeat(horizontalPaddingWelcome);
  const spacesOption = ' '.repeat(horizontalPaddingOption);
  const newLines = '\n'.repeat(Math.max(0, verticalPadding - 6));

  if (currChoiceUD === 1) {
    exit = textWithBackgroundInColor(exit, 'grey');
  } else if (currChoiceLR === 0) {
    login = textWithBackgroundInColor(login, 'grey');
  } else if (currChoiceLR === 1) {
    register = textWithBackgroundInColor(register, 'grey');
  }

  process.stdout.write(`${newLines}${spacesWelcome}${getBoldMessage(message)}\n`);
  process.stdout.write(`\n\n\n${spacesOption}${optionMessage}`);
  printOnScreenCoördinate(threeColumns - 4, verticalPadding + 4, login);
  printOnScreenCoördinate(2 * threeColumns - 4, verticalPadding + 4, register);
  printOnScreenCoördinate(
    Math.floor(process.stdout.columns / 2) - 2,
    Math.min(process.stdout.rows, verticalPadding + 7),
    exit,
  );
  setCursorBottomLeft();
}

export async function displayLoginMessage(message: LoginResponse, ws: WebSocket) {
  clearScreen();
  setCursorTopLeft();
  hideCursor();
  if (message.goal === 'login') {
    if (message.success === 'true') {
      enableMessaging(ws);
    } else {
      console.log('Failed to log in. Reason: ' + message.message + '\n');
      const rlPromise = readlinePromise.createInterface({
        input: process.stdin,
        output: process.stdout,
        terminal: true,
      });
      await rlPromise.question('Press enter to go back to the menu\n');
      rlPromise.close();
      void startScreen(ws);
    }
  } else if (message.goal === 'register') {
    if (message.success === 'true') {
      enableMessaging(ws);
    } else {
      console.log('Failed to register. Reason: ' + message.message + '\n');
      const rlPromise = readlinePromise.createInterface({
        input: process.stdin,
        output: process.stdout,
        terminal: true,
      });
      await rlPromise.question('Press enter to go back to the menu\n');
      rlPromise.close();
      void startScreen(ws);
    }
  }
}
