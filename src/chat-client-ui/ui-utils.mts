// @author Luna Mei Baeyens
// @date 2024-02-21

import * as readline from 'readline';
import * as readlinePromise from 'readline/promises';
import type { WebSocket } from 'ws';
import { PossiblePositions, getMaxMessageLength, handleTypedMessage } from './ui-messages.mjs';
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
import { type Help } from './ui-help.mjs';
import { startScreen } from './ui-startscreen.mjs';
import { registerFunction } from '../help-functions/login/login.mjs';

/**
 * keeps track of current userInput, gets resetted when user presses enter.
 */
let userInput = '';

export const friendsList: string[] = [];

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

const allReadlines: readline.Interface[] = [];

/**
 * Makes a new readline instance and closes all other readline instances. If you are using this in a while loop in the function waitForUser, define a const rl before the while loop.
 * @returns readline instance
 */
export function createReadline(): readline.Interface {
  clearAllReadline();
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  allReadlines.push(rl);
  return rl;
}

export function clearAllReadline() {
  while (allReadlines.length !== 0) {
    const rl = allReadlines.pop();
    if (rl !== undefined) {
      rl.close();
    }
  }
}
/**
 * Makes a new async eadline instance and closes all other readline instances. For await readlinePromise you don't have to define a const rl before.
 * @returns async readline instance
 */
export function createAsyncReadline(): readline.promises.Interface {
  clearAllReadline();
  const rl = readlinePromise.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  allReadlines.push(rl);
  return rl;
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
  let escapePressed = false;

  const rl = createReadline();

  while (!enterPressed && !escapePressed) {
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
      title.includes('Welcome in the menu, please choose an option.') ? 'mainMENU' : undefined,
      currChoiceLR,
      currChoiceUD,
      options.length - 1,
      1,
      enterPressed,
      title.includes('Welcome in the menu, please choose an option.') ? false : escapePressed,
      false,
    );
    currChoiceLR = newValues[0];
    currChoiceUD = newValues[1];
    enterPressed = newValues[2];
    if (!title.includes('Welcome in the menu, please choose an option.')) {
      escapePressed = newValues[3];
    }
  }
  rl.close();

  showCursor();
  if (currChoiceUD === 0 && !escapePressed) {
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
  hideCursor();

  const middleRow = Math.floor(process.stdout.rows / 2);
  const middleColumn = Math.floor(process.stdout.columns / 2);
  const columns = Math.floor(process.stdout.columns / (options.length + 1));

  let messageYpos = Math.max(0, middleRow - 4);
  const escapeXpos = Math.max(0, middleColumn - Math.floor(escape.length / 2));
  const escapeYpos = process.stdout.rows - 1;
  const YPosOptions = Math.min(process.stdout.rows - 2, middleRow + 3);

  if (welcomeMessage.includes('$')) {
    const splittedMessage = welcomeMessage.split('$');
    for (const message of splittedMessage) {
      const messageXpos = Math.max(0, middleColumn - Math.floor(message.length / 2));
      if (messageYpos === Math.max(0, middleRow - 4)) {
        printOnScreenCoördinate(messageXpos, messageYpos, getBoldMessage(message));
      } else {
        printOnScreenCoördinate(messageXpos, messageYpos, message);
      }
      messageYpos += 1;
    }
  } else {
    const messageXpos = Math.max(0, middleColumn - Math.floor(welcomeMessage.length / 2));
    printOnScreenCoördinate(messageXpos, messageYpos, getBoldMessage(welcomeMessage));
  }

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
export async function createList(
  title: string,
  emptyListMsg: string,
  list: string[],
  optionList: OptionList[],
  options: Option[],
  escape: Option,
  ws: WebSocket,
) {
  if (title.includes('FRIENDS')) {
    for (const friend of list) {
      if (friendsList.indexOf(friend) === -1) {
        friendsList.push(friend);
      }
    }
    list = friendsList;
  }

  let currChoiceLR = 0;
  let currChoiceUD = options.length === 0 || list.length === 0 ? 0 : 1;
  let enterPressed = false;
  let escapePressed = false;
  const maxChoiceUD = optionList.length === 0 ? 0 : options.length === 0 ? list.length : list.length + 1;

  const rl = createReadline();
  hideCursor();

  while (!enterPressed && !escapePressed) {
    printList(title, emptyListMsg, list, optionList, options, escape, currChoiceLR, currChoiceUD);
    const newValues = await waitForUser(
      ws,
      rl,
      undefined,
      currChoiceLR,
      currChoiceUD,
      currChoiceUD !== 0 || options.length === 0 ? optionList.length - 1 : options.length - 1,
      maxChoiceUD,
      enterPressed,
      escapePressed,
      false,
    );
    currChoiceLR = newValues[0];
    currChoiceUD = newValues[1];
    enterPressed = newValues[2];
    escapePressed = newValues[3];
  }
  setCurrentPage(possiblePages.MENU);
  if (
    (currChoiceUD === list.length && options.length === 0) ||
    (currChoiceUD === list.length + 1 && options.length !== 0) ||
    optionList.length === 0 ||
    escapePressed
  ) {
    escape.action();
  } else if (currChoiceUD === 0 && options.length !== 0) {
    const option = options[currChoiceLR];
    if (option !== undefined) {
      option.action();
    }
  } else {
    let chosenItem;
    if (options.length === 0) {
      chosenItem = list[currChoiceUD];
    } else {
      chosenItem = list[currChoiceUD - 1];
    }
    if (chosenItem !== undefined) {
      if (currChoiceLR === 0 && optionList[1] !== undefined) {
        optionList[1].action(chosenItem);
      } else if (optionList[0] !== undefined) {
        optionList[0].action(chosenItem);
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
  emptyListMessage: string,
  list: string[],
  optionList: OptionList[],
  options: Option[],
  escape: Option,
  currChoiceLR: number,
  currChoiceUD: number,
) {
  clearScreen();
  let back = escape.label;
  let remove = '';
  let accept = '';

  const availableRows = process.stdout.rows - (options.length === 0 ? 6 : 7);
  const middleColumn = Math.floor(process.stdout.columns / 2);

  const messageXPos = Math.max(0, middleColumn - Math.floor(message.length / 2));

  const optionXPos = 0;

  const backXPos = Math.max(0, middleColumn - Math.floor(back.length / 2));
  const backYPos = process.stdout.rows - 1;

  if (options.length === 0 && message !== 'NOTIFICATIONS') {
    setCursorTopLeft();
    console.log(' '.repeat(messageXPos) + getBoldMessage(message));
  } else {
    let totalLength = 0;
    printOnScreenCoördinate(0, 1, getBoldMessage(message));
    let i = options.length - 1;
    while (i >= 0) {
      const option = options[i];
      if (option !== undefined) {
        let optionLabel = option.label;
        totalLength += optionLabel.length + 3;
        if (currChoiceUD === 0 && currChoiceLR === options.indexOf(option)) {
          optionLabel = textWithBackgroundInColor(optionLabel, 'grey');
        }
        printOnScreenCoördinate(process.stdout.columns - totalLength, 1, '│ ' + optionLabel + ' ');
      }
      i--;
    }
    printOnScreenCoördinate(0, 2, '─'.repeat(process.stdout.columns));
  }

  let page = list.length === 0 ? 1 : Math.floor(Math.max(0, currChoiceUD - 1) / availableRows) + 1;
  if (currChoiceUD === list.length && list.length !== 0) {
    page = Math.floor(Math.max(0, currChoiceUD - 1) / availableRows) + 1;
  }

  if (list.length !== 0) {
    const startIndex = (page - 1) * availableRows;
    const endIndex = Math.min(startIndex + availableRows, list.length);
    const partList = list.slice(startIndex, endIndex);

    let i = 0;

    for (const item of partList) {
      let acceptXPos = 0;
      let removeXPos = 0;
      let totalLength = process.stdout.columns;

      if (optionList[0] !== undefined) {
        totalLength -= optionList[0].label.length;
        removeXPos = totalLength;
        remove = optionList[0].label;
        if (optionList[1] !== undefined) {
          accept = optionList[1].label;
          totalLength -= optionList[1].label.length + 2;
          acceptXPos = totalLength;
        }
      }

      const Ypos = 4 + i;
      const currentItemIndex = startIndex + i;

      let newItem = item;

      if (optionList[0] !== undefined && (optionList[0].label === ' Remove ' || optionList[0].label === ' Leave ')) {
        if (
          (optionList.length > 1 && currChoiceUD === currentItemIndex && options.length === 0) ||
          (currChoiceUD === currentItemIndex + 1 && options.length !== 0)
        ) {
          if (currChoiceLR === 0) {
            accept = textWithBackgroundInColor(accept, 'grey');
          } else {
            remove = textWithBackgroundInColor(remove, 'grey');
          }
        } else if (
          (currChoiceUD === currentItemIndex && options.length === 0) ||
          (currChoiceUD === currentItemIndex + 1 && options.length !== 0)
        ) {
          remove = textWithBackgroundInColor(remove, 'grey');
        }

        printOnScreenCoördinate(acceptXPos, Ypos, accept);
        printOnScreenCoördinate(removeXPos, Ypos, remove);
      } else if (
        optionList[0] !== undefined &&
        optionList[0].label !== ' Remove ' &&
        currChoiceUD === currentItemIndex
      ) {
        newItem = textWithBackgroundInColor(newItem, 'grey');
      }
      printOnScreenCoördinate(optionXPos, Ypos, ' - ' + newItem);
      i += 1;
    }
  } else {
    printOnScreenCoördinate(0, 4, emptyListMessage);
  }

  if (
    (currChoiceUD === list.length && options.length === 0) ||
    optionList.length === 0 ||
    (currChoiceUD === list.length + 1 && options.length !== 0)
  ) {
    back = textWithBackgroundInColor(back, 'grey');
  }
  const pageIndicator = `Page ${page} of ${list.length === 0 ? 1 : Math.floor((list.length - 1) / availableRows + 1)}.`;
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
  emptyListMsg: string,
  list: string[],
  options: OptionList,
  escape: Option,
  ws: WebSocket,
) {
  let currChoiceUD = 0;
  let enterPressed = false;
  let escapePressed = false;
  let currList: string[] = [];

  const rl = createReadline();

  while (!enterPressed && !escapePressed) {
    const currInput = getCurrUserInput();
    currList = list.filter((item) => item.toLowerCase().includes(currInput.toLowerCase()));
    const maxChoiceUD = currList.length;
    printDynamicList(title, emptyListMsg, currList, escape, currChoiceUD, maxChoiceUD);
    const newValues = await waitForUser(
      ws,
      rl,
      'dynamic',
      0,
      currChoiceUD,
      0,
      maxChoiceUD,
      enterPressed,
      escapePressed,
      false,
    );
    currChoiceUD = newValues[1];
    enterPressed = newValues[2];
    escapePressed = newValues[3];
  }

  if (currChoiceUD === currList.length || currList.length === 0 || escapePressed) {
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
function printDynamicList(
  message: string,
  emptyListMsg: string,
  list: string[],
  escape: Option,
  currChoiceUD: number,
  maxChoiceUD: number,
) {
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

  let page = list.length === 0 ? 1 : Math.floor(currChoiceUD / availableRows) + 1;
  if (currChoiceUD === list.length) {
    page = Math.floor((currChoiceUD - 1) / availableRows) + 1;
  }

  if (list.length !== 0) {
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
  } else {
    printOnScreenCoördinate(0, 3, emptyListMsg);
  }

  if (currChoiceUD === maxChoiceUD || list.length === 0) {
    back = textWithBackgroundInColor(back, 'grey');
  }
  const pageIndicator = `Page ${page} of ${list.length === 0 ? 1 : Math.floor((list.length - 1) / availableRows + 1)}.`;
  const pageXPos = Math.max(0, middleColumn - Math.floor(pageIndicator.length / 2));
  const pageYpos = process.stdout.rows - 2;

  printOnScreenCoördinate(pageXPos, pageYpos, pageIndicator);
  printOnScreenCoördinate(backXPos, backYPos, back);
  printOnScreenCoördinate(messageXPos, messageYPos, message + ' ' + getCurrUserInput());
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
export async function createHelp(title: string, list: Help[], escape: Option, ws: WebSocket) {
  let enterPressed = false;
  let escapePressed = false;
  let currChoiceUD = 0;

  const rl = createReadline();

  while (!enterPressed && !escapePressed) {
    printHelp(title, list, currChoiceUD, escape);
    const newValues = await waitForUser(
      ws,
      rl,
      undefined,
      0,
      currChoiceUD,
      0,
      list.length,
      enterPressed,
      escapePressed,
      false,
    );
    currChoiceUD = newValues[1];
    enterPressed = newValues[2];
    escapePressed = newValues[3];
  }
  if (currChoiceUD === list.length || escapePressed) {
    escape.action();
  } else {
    const chosen = list[currChoiceUD];
    if (chosen !== undefined) {
      chosen.action();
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
function printHelp(message: string, list: Help[], currChoiceUD: number, escape: Option) {
  clearScreen();
  hideCursor();
  const copiedList = list.map((item) => ({ ...item }));
  let back = escape.label;
  let availableRows = process.stdout.rows - 4;
  const middleColumn = Math.floor(process.stdout.columns / 2);
  let page = 0;

  const messageXPos = Math.max(0, middleColumn - Math.floor(message.length / 2));
  const messageYPos = 0;
  const backXPos = Math.max(0, middleColumn - Math.floor(back.length / 2));
  const backYPos = process.stdout.rows - 1;

  const longestWordLength = Math.max(...copiedList.map((option) => option.name.length));

  let totalPages = 1;
  for (const helpItem of copiedList) {
    helpItem.substring = splitString(helpItem.description, process.stdout.columns - longestWordLength - 3);
    availableRows -= helpItem.substring.length + 1;
    if (availableRows < 0) {
      totalPages++;
      helpItem.page = totalPages;
      availableRows = process.stdout.rows - 4;
    } else {
      helpItem.page = totalPages;
    }
  }

  let chosenItem;
  if (currChoiceUD < copiedList.length) {
    chosenItem = copiedList[currChoiceUD];
  } else {
    back = textWithBackgroundInColor(back, 'grey');
    page = totalPages;
  }

  if (chosenItem !== undefined) {
    page = chosenItem.page;
    chosenItem.name = textWithBackgroundInColor(chosenItem.name, 'grey');
  }

  const filteredList = copiedList.filter((helpItem) => helpItem.page === page);
  let row = 3;
  const startDescription = longestWordLength + 3;

  for (const item of filteredList) {
    printOnScreenCoördinate(0, row, item.name);
    for (const description of item.substring) {
      printOnScreenCoördinate(startDescription, row, description);
      row++;
    }
    row++;
  }

  const pageIndicator = `Page ${page} of ${totalPages}.`;
  const pageXPos = Math.max(0, middleColumn - Math.floor(pageIndicator.length / 2));
  const pageYpos = process.stdout.rows - 2;

  printOnScreenCoördinate(pageXPos, pageYpos, pageIndicator);
  printOnScreenCoördinate(backXPos, backYPos, back);
  printOnScreenCoördinate(messageXPos, messageYPos, getBoldMessage(message));
}

function splitString(input: string, substringLength: number): string[] {
  const substrings: string[] = [];
  let currentSubstring: string = '';

  const words: string[] = input.split(' ');

  for (const word of words) {
    if (currentSubstring.length + word.length <= substringLength) {
      currentSubstring += (currentSubstring ? ' ' : '') + word;
    } else {
      substrings.push(currentSubstring);
      currentSubstring = word;
    }
  }

  if (currentSubstring) {
    substrings.push(currentSubstring);
  }

  return substrings;
}

/**
 * Records all keypresses and stores it in the userInput (if it's a char) and checks if arrows or enter is pressed.
 *
 * @param ws Websocket
 * @param option type undefined unless for handling messages
 * @param currChoiceLR Where the user is located in terms of left and right on the screen
 * @param currChoiceUD Where the user is located in terms of up and down on the screen
 * @param maxLR Maximum value that a user can go to the right
 * @param maxUD Maximum value that a user can go down
 * @param enterPressed Checks if user pressed enter
 */
export function waitForUser(
  ws: WebSocket,
  rl: readline.Interface,
  option: string | undefined,
  currChoiceLR: number,
  currChoiceUD: number,
  maxLR: number,
  maxUD: number,
  enterPressed: boolean,
  escapePressed: boolean,
  isOverview: boolean = false,
  currentSection: PossiblePositions = PossiblePositions.NOT_RELATED,
): Promise<[number, number, boolean, boolean, boolean, string]> {
  return new Promise((resolve) => {
    readline.emitKeypressEvents(process.stdin);
    process.stdin.once('keypress', (ch, key: readline.Key) => {
      enterPressed = false;
      let lastUserInput = '';
      if (key.name === 'left') {
        if ((option === 'messages' && isOverview) || option !== 'messages') {
          if (currChoiceLR > 0) {
            currChoiceLR -= 1;
          }
        }
      } else if (key.name === 'right') {
        if ((option === 'messages' && isOverview) || option !== 'messages') {
          if (currChoiceLR < maxLR) {
            currChoiceLR += 1;
          }
        }
      } else if (key.name === 'up') {
        if (
          (option === 'messages' &&
            (isOverview || currChoiceLR === 1 || (!isOverview && currentSection === PossiblePositions.MESSAGES))) ||
          option !== 'messages'
        ) {
          if (currChoiceUD > 0) {
            currChoiceUD -= 1;
          }
        }
      } else if (key.name === 'down') {
        if (
          (option === 'messages' &&
            (isOverview || currChoiceLR === 1 || (!isOverview && currentSection === PossiblePositions.MESSAGES))) ||
          option !== 'messages'
        ) {
          if (currChoiceUD < maxUD) {
            currChoiceUD += 1;
          }
        }
      } else if (key.name === 'escape') {
        escapePressed = true;
        if (option === undefined) {
          rl.close();
        }
        if (option === 'messages') {
          if (isOverview) {
            rl.close();
            enterPressed = true;
            handleTypedMessage('close_channel', ws);
          } else {
            isOverview = true;
          }
        }
      } else if (key.name === 'return') {
        enterPressed = true;
        if (option === 'lookup' && currChoiceLR === 0) {
          rl.close();
        } else {
          lastUserInput = userInput;
          userInput = '';
          if (option === 'messages') {
            if (!isOverview && currentSection === PossiblePositions.TYPING) {
              handleTypedMessage(lastUserInput, ws);
              rl.close();
            } else if (isOverview) {
              userInput = lastUserInput;
              enterPressed = false;
              isOverview = false;
            } else {
              rl.close();
            }
          } else {
            rl.close();
          }
        }
      } else if (key.name === 'backspace') {
        userInput = userInput.slice(0, -1);
        lastUserInput = userInput;
      } else if (key.sequence !== undefined && isPrintableASCII(key.sequence)) {
        if (
          (option === 'messages' && userInput.length <= getMaxMessageLength()) ||
          option === undefined ||
          option === 'dynamic' ||
          option === 'password'
        ) {
          if (
            !(
              option === 'messages' &&
              (userInput.length > getMaxMessageLength() || (currentSection !== PossiblePositions.TYPING && !isOverview))
            ) &&
            !(option === 'password' && userInput.length >= 30) &&
            !isOverview
          ) {
            userInput += key.sequence;
            lastUserInput = userInput;
          }

          if (option === 'dynamic') {
            currChoiceUD = 0;
          }
        }
        if (option === 'lookup' && currChoiceLR === 0) {
          userInput += key.sequence;
        }
      }
      resolve([currChoiceLR, currChoiceUD, enterPressed, escapePressed, isOverview, lastUserInput]);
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

export async function showLoginError(
  ws: WebSocket,
  rl: readline.ReadLine,
  type: string,
  message: string,
): Promise<undefined> {
  let enterPressed = false;

  while (!enterPressed) {
    clearScreen();
    setCursorTopLeft();
    console.log(message);
    printOnScreenCoördinate(0, 2, 'Press enter to go back!');
    const newValues = await waitForUser(ws, rl, '', 0, 0, 0, 0, enterPressed, false, false);
    enterPressed = newValues[2];
  }

  clearScreen();
  setCursorTopLeft();
  if (type === 'startscreen') {
    startScreen(ws);
  } else if (type === 'register') {
    await registerFunction(ws);
  }
  return;
}

/**
 * Returns current user input
 */
export function getCurrUserInput(): string {
  return userInput;
}

export function resetUserInput() {
  userInput = '';
}

let currentPage: possiblePages;

export function getCurrentPage(): possiblePages {
  return currentPage;
}

export enum possiblePages {
  MENU,
  CHANNELS,
  FRIENDS,
  OPENCHANNEL,
}

export function setCurrentPage(page: possiblePages) {
  currentPage = page;
}
