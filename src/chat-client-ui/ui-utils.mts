// @author Luna Mei Baeyens
// @date 2024-02-21
// TODO: rename file to ui_utils.mts

import * as readline from 'readline';
import type { WebSocket } from 'ws';
import { handleChannelOptions, handleTypedMessage } from './ui-messages.mjs';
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
import { getUserOpenChannel, setUserOpenChannel } from '../chat-client/chat-client.mjs';

/**
 * keeps track of current userInput, gets resetted when user presses enter.
 */
let userInput = '';

/**
 * keeps track of last userInput, gets updated when user presses enter.
 */
let lastUserInput = '';

/**
 * label: string
 * action if function is not async: () => Function( <parameters> )
 * action if function is async: () => void Function( <parameters> )
 */
export interface Option {
  label: string;
  action: () => void;
}

/**
 * label: string
 * action if function is not async: (chosenItem: string) => Function(chosenItem, <parameters> )
 * action if function is async: (chosenItem: string) => void Function(chosenItem, <parameters> )
 */
export interface OptionList {
  label: string;
  action: (chosenItem: string) => void;
}

/**
 * Will create a new menu and wait for userinput untill user presses enter and then call the right function
 *
 * @param title Welcome message for this screen
 * @param options The options the user can choose on this screen, together with the function that will be called when this option is chosen
 * @param escape The option to log out/exit/go back to menu, together with the function that will be called when this option is chosen
 * @param ws Websocket
 */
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

/**
 * Prints the menu on the correct way and rescales after each keypress when necessary
 *
 * @param welcomeMessage Welcome message for this screen
 * @param options The options the user can choose on this screen
 * @param escape The option to log out/exit/go back to menu
 * @param currChoiceLR Where the user is located in terms of left and right on the screen
 * @param currChoiceUD Where the user is located in terms of up and down on the screen
 */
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

/**
 * Will create a list with all the items and wait for userinput untill user presses enter and then call the right function
 *
 * @param title Welcome message for this screen
 * @param list The list that will be chosen from
 * @param options The options the user can choose on this screen (accept and/or remove), together with the function that will be called when this option is chosen
 * @param escape The option to log out/exit/go back to menu, together with the function that will be called when this option is chosen
 * @param ws Websocket
 */
export async function createList(title: string, list: string[], options: OptionList[], escape: Option, ws: WebSocket) {
  let currChoiceLR = 0;
  let currChoiceUD = 0;
  let enterPressed = false;
  const maxChoiceUD = options.length === 0 ? 0 : list.length;

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });

  hideCursor();

  while (!enterPressed) {
    printList(title, list, options, escape, currChoiceLR, currChoiceUD);
    const newValues = await waitForUser(
      ws,
      rl,
      undefined,
      currChoiceLR,
      currChoiceUD,
      options.length - 1,
      maxChoiceUD,
      enterPressed,
    );
    currChoiceLR = newValues[0];
    currChoiceUD = newValues[1];
    enterPressed = newValues[2];
  }

  if (currChoiceUD === list.length || options.length === 0) {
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

/**
 * Prints the list on the correct way and rescales after each keypress when necessary
 *
 * @param message Message for this screen
 * @param list The list that will be printed out
 * @param options The options (accept and/or remove) the user can choose on this screen
 * @param escape The option to log out/exit/go back to menu
 * @param currChoiceLR Where the user is located in terms of left and right on the screen
 * @param currChoiceUD Where the user is located in terms of up and down on the screen
 */
function printList(
  message: string,
  list: string[],
  options: OptionList[],
  escape: Option,
  currChoiceLR: number,
  currChoiceUD: number,
) {
  let back = escape.label;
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

    let newItem = item;

    if (options[0] !== undefined && options[0].label === ' Remove ') {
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
    } else if (options[0] !== undefined && options[0].label !== ' Remove ' && currChoiceUD === currentItemIndex) {
      newItem = textWithBackgroundInColor(newItem, 'grey');
    }
    printOnScreenCoördinate(optionXPos, Ypos, ' - ' + newItem);
    i += 1;
  }

  if (currChoiceUD === list.length || options.length === 0) {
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
 * Will create a dynamic list that changes when user is typing and waits until user presses enter and then call the right function
 *
 * @param title Welcome message for this screen
 * @param list The list that will be chosen from
 * @param options The options the user can choose on this screen (accept and/or remove), together with the function that will be called when this option is chosen
 * @param escape The option to log out/exit/go back to menu, together with the function that will be called when this option is chosen
 * @param ws Websocket
 */
export async function createDynamicList(
  title: string,
  list: string[],
  options: OptionList,
  escape: Option,
  ws: WebSocket,
) {
  let currChoiceUD = 0;
  let enterPressed = false;
  let currList: string[] = [];

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });

  while (!enterPressed) {
    const currInput = getCurrUserInput();
    currList = list.filter((item) => item.toLowerCase().includes(currInput.toLowerCase()));
    const maxChoiceUD = currList.length;
    printDynamicList(title, currList, escape, currChoiceUD, maxChoiceUD);
    const newValues = await waitForUser(ws, rl, 'dynamic', 0, currChoiceUD, 0, maxChoiceUD, enterPressed);
    currChoiceUD = newValues[1];
    enterPressed = newValues[2];
  }

  if (currChoiceUD === currList.length || currList.length === 0) {
    escape.action();
  } else {
    const chosenItem = currList[currChoiceUD];
    if (chosenItem !== undefined) {
      clearScreen();
      setCursorTopLeft();
      options.action(chosenItem);
    }
  }
}

/**
 * Prints the dynamic list on the correct way and rescales after each keypress when necessary
 *
 * @param message Message for this screen
 * @param list The list that will be printed out
 * @param options The options (accept and/or remove) the user can choose on this screen
 * @param escape The option to log out/exit/go back to menu
 * @param currChoiceLR Where the user is located in terms of left and right on the screen
 * @param currChoiceUD Where the user is located in terms of up and down on the screen
 */
function printDynamicList(message: string, list: string[], escape: Option, currChoiceUD: number, maxChoiceUD: number) {
  clearScreen();
  showCursor();
  let back = escape.label;
  const availableRows = process.stdout.rows - 6;
  const middleColumn = Math.floor(process.stdout.columns / 2);

  const messageXPos = 0;
  const messageYPos = 0;
  const optionXPos = 0;
  const backXPos = Math.max(0, middleColumn - Math.floor(back.length / 2));
  const backYPos = process.stdout.rows - 1;

  let page = Math.floor(currChoiceUD / availableRows) + 1;
  if (currChoiceUD === list.length) {
    page = Math.floor((currChoiceUD - 1) / availableRows) + 1;
  }
  const startIndex = (page - 1) * availableRows;
  const endIndex = Math.min(startIndex + availableRows, list.length);
  const partList = list.slice(startIndex, endIndex);

  let i = 0;
  for (const item of partList) {
    const Ypos = 3 + i;
    const currentItemIndex = startIndex + i;
    let newItem = item;

    if (currChoiceUD === currentItemIndex) {
      newItem = textWithBackgroundInColor(newItem, 'grey');
    }
    printOnScreenCoördinate(optionXPos, Ypos, ' - ' + newItem);
    i += 1;
  }

  if (currChoiceUD === maxChoiceUD || list.length === 0) {
    back = textWithBackgroundInColor(back, 'grey');
  }
  const pageIndicator = `Page ${page} of ${Math.floor((list.length - 1) / availableRows + 1)}.`;
  const pageXPos = Math.max(0, middleColumn - Math.floor(pageIndicator.length / 2));
  const pageYpos = process.stdout.rows - 2;

  printOnScreenCoördinate(pageXPos, pageYpos, pageIndicator);
  printOnScreenCoördinate(backXPos, backYPos, back);
  printOnScreenCoördinate(messageXPos, messageYPos, message + ' ' + getCurrUserInput());
}

/**
 * Records all keypresses and stores it in the userInput (if it's a char) and checks if arrows or enter is pressed.
 *
 * @param ws Websocket
 * @param rl current readline interface
 * @param option type undefined unless for handling messages
 * @param currChoiceLR Where the user is located in terms of left and right on the screen
 * @param currChoiceUD Where the user is located in terms of up and down on the screen
 * @param maxLR Maximum value that a user can go to the right
 * @param maxUD Maximum value that a user can go down
 * @param enterPressed Checks if user pressed enter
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
): Promise<[number, number, boolean, string]> {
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
      } else if (key.name === 'escape') {
        if (option === 'messages') {
          handleTypedMessage('close_channel', ws);
        }
      } else if (key.sequence === '\r') {
        enterPressed = true;
        if (option === 'messages') {
          messageOptions(userInput, currChoiceLR, rl, ws);
        }
        lastUserInput = userInput;
        userInput = '';
        rl.close();
      } else if (key.name === 'backspace') {
        userInput = userInput.slice(0, -1);
        lastUserInput = userInput;
      } else if (key.sequence !== undefined && isPrintableASCII(key.sequence)) {
        if ((option === 'messages' && currChoiceLR === 0) || option === undefined || option === 'dynamic') {
          userInput += key.sequence;
          lastUserInput = userInput;
        }
        if (option === 'dynamic') {
          currChoiceUD = 0;
        }
      }
      resolve([currChoiceLR, currChoiceUD, enterPressed, lastUserInput]);
    });
  });
}

function isPrintableASCII(sequence: string) {
  for (let i = 0; i < sequence.length; i++) {
    const charCode = sequence.charCodeAt(i);
    if (charCode < 32 || charCode > 126) {
      return false;
    }
  }
  return true;
}

function messageOptions(userInput: string, currChoiceLR: number, rl: readline.Interface, ws: WebSocket) {
  if (currChoiceLR === 0) {
    handleTypedMessage(userInput, ws);
  } else {
    rl.close();
    const channel = getUserOpenChannel();
    setUserOpenChannel(undefined);
    clearScreen();
    handleChannelOptions(channel, ws);
  }
}

/**
 * Returns current user input
 */
export function getCurrUserInput(): string {
  return userInput;
}

/**
 * Returns current user input
 */
export function getLastUserInput(): string {
  return lastUserInput;
}
