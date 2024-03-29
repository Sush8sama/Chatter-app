// @author Lars Jacobs
// @Date  2023-11-22

import { WebSocket } from 'ws';

import { generateKeyPair } from '../crypto/asymmetric-encryption.mjs';
import { setUserPrivateKey, setUserSymmetricKey } from '../../chat-client/chat-client.mjs';
import {
  encryptDataSymmetric,
  generateIV,
  generateSymmetricKeyFromPasswordAndUserId,
} from '../crypto/symmetric-encryption.mjs';
import { validate } from 'email-validator';
import { sendData } from '../type-parsing/data-parser.mjs';
import { Register, type Login, type Salt } from '../type-parsing/protocol-types.mjs';
import { fastHash, fastHashSalt } from '../../password-hash/fast-password-hash.mjs';
import { createAsyncReadline, createReadline, showLoginError, waitForUser } from '../../chat-client-ui/ui-utils.mjs';
import { clearScreen, printOnScreenCoördinate, setCursorTopLeft } from '../../chat-client-ui/ui-commands.mjs';

let currUsername = '';

export async function login(ws: WebSocket) {
  console.log('Please give your username and password.\n');
  const username = await createAsyncReadline().question('Username (email): ');
  currUsername = username;
  getSalt(username, ws); //continues the login process
}

export async function registerFunction(ws: WebSocket) {
  const accepted = await createAsyncReadline().question(
    '\nFor correct functioning of our application, we store some of your data, including your email adress.\nDo you agree? (y/n): ',
  );
  if (accepted === 'n' || accepted === 'no') {
    return await showLoginError(ws, createAsyncReadline(), 'startscreen', 'Registration aborted.');
  } else if (accepted !== 'y' && accepted !== 'yes') {
    return await showLoginError(ws, createAsyncReadline(), 'register', 'Please type "y" or "n".');
  }

  const username: string = await askEmail(ws);
  if (username === '') {
    return;
  }
  currUsername = username;

  let nickname = await createAsyncReadline().question('Nickname: ');
  while (nickname.length > 20 || nickname === '') {
    if (nickname.length > 20) {
      return await showLoginError(ws, createAsyncReadline(), 'register', 'Nickname must be shorter than 20 characters');
    }
    if (nickname === '') {
      return await showLoginError(ws, createAsyncReadline(), 'startscreen', 'No nickname entered.');
    }
    nickname = await createAsyncReadline().question('Nickname:\n');
  }
  const password = await askPassword(ws);
  if (password === '') {
    return;
  }
  const hashSalt = fastHashSalt(password);
  let hashPass;
  let salt;
  if (hashSalt && hashSalt[0] && hashSalt[1]) {
    hashPass = hashSalt[0];
    salt = hashSalt[1];
  } else {
    return await showLoginError(ws, createAsyncReadline(), 'startscreen', 'Unexpected error, please try again.');
  }

  const keys = generateKeyPair();
  if (keys === undefined) {
    return await showLoginError(ws, createAsyncReadline(), 'startscreen', 'Error generating keys, please try again.');
  }
  setUserPrivateKey(keys.privateKey);
  const iv = generateIV();
  const symmetricKey = generateSymmetricKeyFromPasswordAndUserId(password, username);
  const encryptedPrivateKey = encryptDataSymmetric(symmetricKey, iv, Buffer.from(keys.privateKey));

  const register: Register = {
    username: username,
    password: hashPass,
    nickname: nickname,
    salt: salt,
    publicKey: keys.publicKey,
    privateKey: encryptedPrivateKey.toString('base64'),
    iv: iv.toString('base64'),
  };

  sendData(JSON.stringify(register), 'Register', ws);
  return;
}

async function askEmail(ws: WebSocket): Promise<string> {
  const email = await createAsyncReadline().question('Please input your email: ');
  if (email === '') {
    await showLoginError(ws, createAsyncReadline(), 'startscreen', 'No email entered.');
    return email;
  }
  if (!validate(email)) {
    await showLoginError(ws, createAsyncReadline(), 'register', 'Not a valid email.');
    return '';
  }
  return email;
}

async function askPassword(ws: WebSocket): Promise<string> {
  printOnScreenCoördinate(0, 6, ' '.repeat(process.stdout.columns));
  printOnScreenCoördinate(0, 7, ' '.repeat(process.stdout.columns));
  let enterPressed = false;
  let password = '';
  let repeat = '';

  const rl = createReadline();
  while (!enterPressed) {
    printOnScreenCoördinate(0, 6, 'Please input your password: ');
    if (password.length !== 0) {
      printOnScreenCoördinate(29, 6, '*'.repeat(password.length));
    }
    const newValues = await waitForUser(ws, rl, 'dynamic', 0, 0, 0, 0, enterPressed);
    enterPressed = newValues[2];
    password = newValues[3];
  }
  enterPressed = false;

  if (password === '') {
    clearScreen();
    await showLoginError(ws, createReadline(), 'startscreen', 'No password entered');
    return password;
  }

  const rl2 = createReadline();
  while (!enterPressed) {
    printOnScreenCoördinate(0, 7, 'Repeat password: ');
    if (repeat.length !== 0) {
      printOnScreenCoördinate(18, 7, '*'.repeat(repeat.length));
    }
    const newValues = await waitForUser(ws, rl2, 'dynamic', 0, 0, 0, 0, enterPressed);
    enterPressed = newValues[2];
    repeat = newValues[3];
  }
  enterPressed = false;

  if (password !== repeat) {
    clearScreen();
    const rl = createReadline();
    while (!enterPressed) {
      setCursorTopLeft();
      console.log('Passwords did not match, press enter to try again!');
      const newValues = await waitForUser(ws, rl, 'dynamic', 0, 0, 0, 0, enterPressed);
      enterPressed = newValues[2];
    }
    repeat = await askPassword(ws);
    return repeat;
  } else {
    return repeat;
  }
}

function getSalt(username: string, ws: WebSocket) {
  const s: Salt = {
    username: username,
  };
  sendData(JSON.stringify(s), 'Salt', ws);
}

export async function continueLogin(username: string, salt: string, ws: WebSocket) {
  let enterPressed = false;
  let password = '';

  const rl = createReadline();
  while (!enterPressed) {
    printOnScreenCoördinate(0, 4, 'Password: ');
    if (password.length !== 0) {
      printOnScreenCoördinate(11, 4, '*'.repeat(password.length));
    }
    const newValues = await waitForUser(ws, rl, 'dynamic', 0, 0, 0, 0, enterPressed);
    enterPressed = newValues[2];
    password = newValues[3];
  }

  const hash = fastHash(password.concat(salt));
  const login: Login = {
    username: username,
    password: hash,
  };

  const symmetricKey = generateSymmetricKeyFromPasswordAndUserId(password, username);
  setUserSymmetricKey(symmetricKey);

  sendData(JSON.stringify(login), 'Login', ws);
}

export async function invalidEmail(ws: WebSocket) {
  // user does not exist if salt is undefined
  await showLoginError(
    ws,
    createReadline(),
    'startscreen',
    'User does not exist. Please try again or register if you do not have an account yet.',
  );
}

export function getUsername() {
  return currUsername;
}
