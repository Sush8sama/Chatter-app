// @author Luna Mei Baeyens
// @date 2024-02-24

import type { WebSocket } from 'ws';
import { login, registerFunction } from '../help-functions/login/login.mjs';
import { type Option, createMenu, createAsyncReadline } from './ui-utils.mjs';
import { clearScreen, setCursorTopLeft, hideCursor, clearLine, printOnScreenCoördinate } from './ui-commands.mjs';
import { clientStop, enableMessaging, getUserSymmetricKey, setUserPrivateKey } from '../chat-client/chat-client.mjs';
import type { LoginResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import { decryptDataSymmetric } from '../help-functions/crypto/symmetric-encryption.mjs';

/**
 * startscreen
 */
export function startScreen(ws: WebSocket) {
  const message =
    'Welcome to the Team 07 Chat App! Do you want to log in or register?$Please use arrows and enter to navigate!';
  const options: Option[] = [
    { label: ' Login ', action: () => void login(ws) },
    { label: ' Register ', action: () => void registerFunction(ws) },
  ];
  const escape: Option = { label: ' Exit ', action: () => clientStop(ws) };

  void createMenu(message, options, escape, ws);
}

/**
 * displays login messages
 */
export async function displayLoginMessage(message: LoginResponse, ws: WebSocket) {
  clearScreen();
  setCursorTopLeft();
  hideCursor();
  if (message.goal === 'login') {
    if (message.success === true) {
      const encryptedPrivateKey = message.privateKey;
      const IV = message.iv;
      if (encryptedPrivateKey === undefined || IV === undefined) {
        clearLine(0);
        printOnScreenCoördinate(0, 0, 'Error: no private key or IV found.');
        return;
      }
      const symmetricKey = getUserSymmetricKey();
      if (symmetricKey === undefined) {
        clearLine(0);
        printOnScreenCoördinate(0, 0, 'Error: no symmetric key found.');
        return;
      }
      const decryptedPrivateKey = decryptDataSymmetric(
        symmetricKey,
        Buffer.from(IV, 'base64'),
        Buffer.from(encryptedPrivateKey, 'base64'),
      );
      setUserPrivateKey(decryptedPrivateKey.toString('utf-8'));

      enableMessaging(ws);
    } else {
      clearLine(0);
      printOnScreenCoördinate(0, 0, 'Failed to log in. Reason: ' + message.message + '\n');
      await createAsyncReadline().question('Press enter to go back to the menu\n');
      startScreen(ws);
    }
  } else if (message.goal === 'register') {
    if (message.success === true) {
      enableMessaging(ws);
    } else {
      clearLine(0);
      printOnScreenCoördinate(0, 0, 'Failed to register. Reason: ' + message.message + '\n');
      await createAsyncReadline().question('Press enter to go back to the menu\n');
      startScreen(ws);
    }
  }
}
