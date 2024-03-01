// @author Luna Mei Baeyens
// @date 2024-02-21

import * as readline from 'readline';
import { clearScreen, setCursorTopLeft, showCursor } from './ui-commands.mjs';
import type { WebSocket } from 'ws';
import { login, register } from './login-v2.mjs';
import { channels, createNewChannel, joinNewChannel, leaveNewChannel, openNewChannel } from './ui-channels.mjs';
import { friends, sendNewFriend, viewAllFriends, viewAllRequests } from './ui-friends.mjs';
import { invites, sendNewInvite, viewAllInvites } from './ui-invites.mjs';
import { menu } from './ui-menu.mjs';
import { handleTypedMessage } from './ui-messages.mjs';
import { clientStop } from '../../chat-client/chat-client.mjs';

let userInput = '';

/**
 * Records all keypresses and stores it in the userInput (if it's a char) and checks if arrows or enter is pressed.
 */
export function waitForUser(
  ws: WebSocket,
  rl: readline.ReadLine,
  option: string,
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
        switch (option) {
          case 'startscreen':
            startOptions(currChoiceLR, currChoiceUD, ws);
            break;
          case 'menu':
            menuOptions(currChoiceLR, currChoiceUD, ws);
            break;
          case 'channels':
            channelOptions(currChoiceLR, currChoiceUD, ws);
            break;
          case 'friends':
            friendOptions(currChoiceLR, currChoiceUD, ws);
            break;
          case 'invites':
            inviteOptions(currChoiceLR, currChoiceUD, ws);
            break;
        }
      } else if (key.sequence === '\x7F') {
        userInput = userInput.slice(0, -1);
      } else if (key.sequence !== undefined) {
        userInput += key.sequence;
      }
      resolve([currChoiceLR, currChoiceUD, enterPressed]);
    });
  });
}

function startOptions(currChoiceLR: number, currChoiceUD: number, ws: WebSocket) {
  showCursor();
  if (currChoiceUD === 0) {
    clearScreen();
    setCursorTopLeft();
    if (currChoiceLR === 0) {
      void login(ws);
    } else if (currChoiceLR === 1) {
      void register(ws);
    }
  } else {
    clientStop(ws);
  }
}

function menuOptions(currChoiceLR: number, currChoiceUD: number, ws: WebSocket) {
  if (currChoiceUD === 0) {
    if (currChoiceLR === 0) {
      void channels(ws);
    } else if (currChoiceLR === 1) {
      void friends(ws);
    } else if (currChoiceLR === 2) {
      void invites(ws);
    }
  } else {
    showCursor();
    clientStop(ws);
  }
}

function channelOptions(currChoiceLR: number, currChoiceUD: number, ws: WebSocket) {
  clearScreen();
  setCursorTopLeft();
  if (currChoiceUD === 0) {
    if (currChoiceLR === 0) {
      void openNewChannel(ws);
    } else if (currChoiceLR === 1) {
      void createNewChannel(ws);
    } else if (currChoiceLR === 2) {
      void joinNewChannel(ws);
    } else if (currChoiceLR === 3) {
      void leaveNewChannel(ws);
    }
  } else {
    void menu(ws);
  }
}

function friendOptions(currChoiceLR: number, currChoiceUD: number, ws: WebSocket) {
  if (currChoiceUD === 0) {
    if (currChoiceLR === 0) {
      void sendNewFriend(ws);
    } else if (currChoiceLR === 1) {
      viewAllRequests(ws);
    } else if (currChoiceLR === 2) {
      viewAllFriends(ws);
    }
  } else {
    void menu(ws);
  }
}

function inviteOptions(currChoiceLR: number, currChoiceUD: number, ws: WebSocket) {
  if (currChoiceUD === 0) {
    if (currChoiceLR === 0) {
      void sendNewInvite(ws);
    } else if (currChoiceLR === 1) {
      viewAllInvites(ws);
    }
  } else {
    void menu(ws);
  }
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
