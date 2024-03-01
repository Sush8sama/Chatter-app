// @author Luna Mei Baeyens
// @date 2024-02-21
// TODO: rename file to ui_utils.mts

import * as readline from 'readline';
import type { WebSocket } from 'ws';
import { handleTypedMessage } from './ui-messages.mjs';
import {
  hideCursor,
  showCursor,
  clearScreen,
  setCursorTopLeft,
  printOnScreenCoördinate,
  getBoldMessage,
  textWithBackgroundInColor,
  setCursorBottomLeft,
} from './ui-commands.mjs';

let userInput = '';
export interface Option {
  label: string;
  action: () => void;
}

export interface OptionList {
  label: string;
  action: (chosenItem: string) => void;
}

export async function createMenu(title: string, options: Option[], escape: Option, ws: WebSocket) {
  let currChoiceLR = 0;
  let currChoiceUD = 0;
  let enterPressed = false;

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });

  hideCursor();

  while (!enterPressed) {
    print(
      title,
      options.map((option) => option.label),
      escape.label,
      currChoiceLR,
      currChoiceUD,
    );
    const newValues = await waitForUser(
      ws,
      rl,
      undefined,
      currChoiceLR,
      currChoiceUD,
      options.length - 1,
      1,
      enterPressed,
    );
    currChoiceLR = newValues[0];
    currChoiceUD = newValues[1];
    enterPressed = newValues[2];
  }

  showCursor();
  if (currChoiceUD === 0) {
    clearScreen();
    setCursorTopLeft();
    const chosenOption = options[currChoiceLR];
    if (chosenOption !== undefined) {
      chosenOption.action();
    }
  } else {
    escape.action();
  }
}

export function print(
  welcomeMessage: string,
  options: string[],
  escape: string,
  currChoiceLR: number,
  currChoiceUD: number,
) {
  clearScreen();
  setCursorTopLeft();

  const middleRow = Math.floor(process.stdout.rows / 2);
  const middleColumn = Math.floor(process.stdout.columns / 2);
  const columns = Math.floor(process.stdout.columns / (options.length + 1));

  const messageXpos = Math.max(0, middleColumn - Math.floor(welcomeMessage.length / 2));
  const messageYpos = Math.max(0, middleRow - 4);
  const escapeXpos = Math.max(0, middleColumn - Math.floor(escape.length / 2));
  const escapeYpos = process.stdout.rows - 1;
  const YPosOptions = Math.min(process.stdout.rows - 2, middleRow + 3);

  printOnScreenCoördinate(messageXpos, messageYpos, getBoldMessage(welcomeMessage));

  let i = 0;
  for (const option of options) {
    let newOption = option;
    const XPosOption = Math.max(0, (i + 1) * columns - Math.floor(option.length / 2));
    if (i === currChoiceLR && currChoiceUD === 0) {
      newOption = textWithBackgroundInColor(option, 'grey');
    }
    printOnScreenCoördinate(XPosOption, YPosOptions, newOption);
    i++;
  }
  if (currChoiceUD === 1) {
    printOnScreenCoördinate(escapeXpos, escapeYpos, textWithBackgroundInColor(escape, 'grey'));
  } else {
    printOnScreenCoördinate(escapeXpos, escapeYpos, escape);
  }

  setCursorBottomLeft();
}

export async function createList(title: string, list: string[], options: OptionList[], escape: Option, ws: WebSocket) {
  let currChoiceLR = 0;
  let currChoiceUD = 0;
  let enterPressed = false;

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });

  hideCursor();

  while (!enterPressed) {
    printList(title, list, options, currChoiceLR, currChoiceUD);
    const newValues = await waitForUser(
      ws,
      rl,
      undefined,
      currChoiceLR,
      currChoiceUD,
      options.length - 1,
      list.length,
      enterPressed,
    );
    currChoiceLR = newValues[0];
    currChoiceUD = newValues[1];
    enterPressed = newValues[2];
  }

  if (currChoiceUD === list.length) {
    escape.action();
  } else {
    const chosenItem = list[currChoiceUD];
    if (chosenItem !== undefined) {
      clearScreen();
      setCursorTopLeft();
      if (currChoiceLR === 0 && options[1] !== undefined) {
        options[1].action(chosenItem);
      } else if (options[0] !== undefined) {
        options[0].action(chosenItem);
      }
    }
  }
}

function printList(message: string, list: string[], options: OptionList[], currChoiceLR: number, currChoiceUD: number) {
  let back = ' Back to menu ';
  let remove = '';
  let accept = '';

  clearScreen();
  setCursorTopLeft();

  const availableRows = process.stdout.rows - 6;
  const middleColumn = Math.floor(process.stdout.columns / 2);
  const fourColumns = Math.floor(process.stdout.columns / 4);

  const messageXPos = Math.max(0, middleColumn - Math.floor(message.length / 2));
  const messageYPos = 0;

  const optionXPos = 0;

  const backXPos = Math.max(0, middleColumn - Math.floor(back.length / 2));
  const backYPos = process.stdout.rows - 1;

  printOnScreenCoördinate(messageXPos, messageYPos, getBoldMessage(message));

  let page = Math.floor(currChoiceUD / availableRows) + 1;
  if (currChoiceUD === list.length) {
    page = Math.floor((currChoiceUD - 1) / availableRows) + 1;
  }
  const startIndex = (page - 1) * availableRows;
  const endIndex = Math.min(startIndex + availableRows, list.length);
  const partList = list.slice(startIndex, endIndex);

  let i = 0;
  for (const item of partList) {
    let acceptXPos = 0;
    let removeXPos = 0;

    if (options[0] !== undefined) {
      removeXPos = Math.max(0, 4 * fourColumns - options[0].label.length);
      remove = options[0].label;
      if (options[1] !== undefined) {
        accept = options[1].label;
        acceptXPos = Math.max(0, 3 * fourColumns);
      }
    }

    const Ypos = 3 + i;

    const currentItemIndex = startIndex + i;

    if (options.length > 1 && currChoiceUD === currentItemIndex) {
      if (currChoiceLR === 0) {
        accept = textWithBackgroundInColor(accept, 'grey');
      } else {
        remove = textWithBackgroundInColor(remove, 'grey');
      }
    } else if (currChoiceUD === currentItemIndex) {
      remove = textWithBackgroundInColor(remove, 'grey');
    }

    printOnScreenCoördinate(acceptXPos, Ypos, accept);
    printOnScreenCoördinate(removeXPos, Ypos, remove);
    printOnScreenCoördinate(optionXPos, Ypos, item);
    i += 1;
  }

  if (currChoiceUD === list.length) {
    back = textWithBackgroundInColor(back, 'grey');
  }
  const pageIndicator = `Page ${page} of ${Math.floor((list.length - 1) / availableRows + 1)}.`;
  const pageXPos = Math.max(0, middleColumn - Math.floor(pageIndicator.length / 2));
  const pageYpos = process.stdout.rows - 2;

  printOnScreenCoördinate(pageXPos, pageYpos, pageIndicator);
  printOnScreenCoördinate(backXPos, backYPos, back);

  setCursorBottomLeft();
}

/**
 * Records all keypresses and stores it in the userInput (if it's a char) and checks if arrows or enter is pressed.
 */
export function waitForUser(
  ws: WebSocket,
  rl: readline.ReadLine,
  option: string | undefined,
  currChoiceLR: number,
  currChoiceUD: number,
  maxLR: number,
  maxUD: number,
  enterPressed: boolean,
): Promise<[number, number, boolean]> {
  return new Promise((resolve) => {
    readline.emitKeypressEvents(process.stdin);
    process.stdin.once('keypress', (ch, key: readline.Key) => {
      enterPressed = false;
      if (key.name === 'left') {
        if (currChoiceLR > 0) {
          currChoiceLR -= 1;
        }
      } else if (key.name === 'right') {
        if (currChoiceLR < maxLR) {
          currChoiceLR += 1;
        }
      } else if (key.name === 'up') {
        if (currChoiceUD > 0) {
          currChoiceUD -= 1;
        }
      } else if (key.name === 'down') {
        if (currChoiceUD < maxUD) {
          currChoiceUD += 1;
        }
      } else if (key.sequence === '\r') {
        enterPressed = true;
        if (option === 'messages') {
          messageOptions(userInput, ws);
        }
        userInput = '';
        rl.close();
      } else if (key.sequence === '\x7F') {
        userInput = userInput.slice(0, -1);
      } else if (key.sequence !== undefined) {
        userInput += key.sequence;
      }
      resolve([currChoiceLR, currChoiceUD, enterPressed]);
    });
  });
}

function messageOptions(userInput: string, ws: WebSocket) {
  handleTypedMessage(userInput, ws);
}

/**
 * Returns current user input
 */
export function getCurrUserInput(): string {
  return userInput;
}
