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
import { Login, type Otk, type Register, type Salt } from '../type-parsing/protocol-types.mjs';
import { fastHash, fastHashSalt } from '../../password-hash/fast-password-hash.mjs';
import { createAsyncReadline, createReadline, showLoginError, waitForUser } from '../../chat-client-ui/ui-utils.mjs';
import {
  clearLine,
  clearScreen,
  printOnScreenCoördinate,
  setCursorTopLeft,
} from '../../chat-client-ui/ui-commands.mjs';
import { startScreen } from '../../chat-client-ui/ui-startscreen.mjs';

let currUsername = '';

export async function login(ws: WebSocket) {
  clearLine(0);
  printOnScreenCoördinate(0, 0, 'Please give your username and password.\n\n');
  const rl = createAsyncReadline();
  const username = await rl.question('Username (email): ');
  rl.close();
  currUsername = username;
  getSalt(username, ws); //continues the login process
}

export async function continueLogin(username: string, salt: string, ws: WebSocket) {
  const rl = createReadline();
  let enterPressed = false;
  let password = '';
  const message = 'Password: ';

  const messageLen = message.length;
  const terminalWidth = process.stdout.columns;
  const messageLines = Math.ceil(messageLen / terminalWidth); //used to place input directly below message
  let bottomLen = messageLen;
  while (bottomLen >= terminalWidth) {
    bottomLen = bottomLen - terminalWidth;
  }

  while (!enterPressed) {
    printOnScreenCoördinate(0, 4, message);
    if (password.length !== 0) {
      printOnScreenCoördinate(bottomLen + 1, 3 + messageLines, '*'.repeat(password.length));
    }
    const newValues = await waitForUser(ws, rl, 'password', 0, 0, 0, 0, enterPressed, false);
    enterPressed = newValues[2];
    password = newValues[5];
  }
  rl.close();
  enterPressed = false;
  const hash = fastHash(password.concat(salt));
  const login: Login = {
    username: username,
    password: hash,
  };

  const symmetricKey = generateSymmetricKeyFromPasswordAndUserId(password, username);
  setUserSymmetricKey(symmetricKey);

  sendData(JSON.stringify(login), 'Login', ws);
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
  verifyEmail(username, ws);
  const otk = await askOtk();
  if (otk === 0) {
    startScreen(ws);
    return;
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
    otk: otk,
    publicKey: keys.publicKey,
    privateKey: encryptedPrivateKey.toString('base64'),
    iv: iv.toString('base64'),
  };

  sendData(JSON.stringify(register), 'Register', ws);
  return;
}

export async function retryOtk(email: string, ws: WebSocket) {
  const otk: number = await askOtk();
  if (otk === 0) {
    startScreen(ws);
    return;
  }
  const otkSend: Otk = {
    email: email,
    otk: otk,
  };
  sendData(JSON.stringify(otkSend), 'Otk', ws);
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

async function askPassword(
  ws: WebSocket,
  message: string = 'Please input your password. Your password must be between 8 and 30 characters long and contain at least one uppercase letter, one special character and one number: ',
): Promise<string> {
  printOnScreenCoördinate(0, 6, ' '.repeat(process.stdout.columns));
  printOnScreenCoördinate(0, 7, ' '.repeat(process.stdout.columns));
  const rl = createReadline();
  let enterPressed = false;
  let password = '';
  let repeat = '';

  const messageLen = message.length;
  const terminalWidth = process.stdout.columns;
  const messageLines = Math.ceil(messageLen / terminalWidth); //used to place input directly below message
  let bottomLen = messageLen;
  while (bottomLen >= terminalWidth) {
    bottomLen -= terminalWidth;
  }

  while (!enterPressed) {
    clearLine(5 + messageLines);
    printOnScreenCoördinate(0, 6, message);
    if (password.length !== 0 && password.length) {
      printOnScreenCoördinate(bottomLen + 1, 5 + messageLines, '*'.repeat(password.length));
    }
    const newValues = await waitForUser(ws, rl, 'password', 0, 0, 0, 0, enterPressed, false);
    enterPressed = newValues[2];
    password = newValues[5];
  }
  enterPressed = false;

  if (password === '') {
    clearScreen();
    await showLoginError(ws, createAsyncReadline(), 'startscreen', 'No password entered');
    return password;
  }
  if (password.length < 8) {
    clearScreen();
    let enterPressed = false;
    const rlShort = createReadline();
    while (!enterPressed) {
      setCursorTopLeft();
      console.log('Passwords was to short, it must contain at least 8 characters!\nPress enter to try again!');
      const newValues = await waitForUser(ws, rlShort, 'password', 0, 0, 0, 0, enterPressed, false);
      enterPressed = newValues[2];
    }
    password = await askPassword(ws);
    return password;
  }
  if (password.includes(' ')) {
    clearScreen();
    let enterPressed = false;
    const rlSpace = createReadline();
    while (!enterPressed) {
      setCursorTopLeft();
      console.log('Passwords cannot contain spaces!\nPress enter to try again!');
      const newValues = await waitForUser(ws, rlSpace, 'password', 0, 0, 0, 0, enterPressed, false);
      enterPressed = newValues[2];
    }
    password = await askPassword(ws);
    return password;
  }
  const passwordRegex = /^(?=.*[A-Z])(?=.*[?!@#$%^&*])(?=.*[0-9]).+$/;
  if (!passwordRegex.test(password)) {
    clearScreen();
    let enterPressed = false;
    const rlSpecial = createReadline();
    while (!enterPressed) {
      setCursorTopLeft();
      console.log(
        'Passwords has to contain one of these special characters (?!@#$%^&*), a capital and a number.\nPress enter to try again!',
      );
      const newValues = await waitForUser(ws, rlSpecial, 'password', 0, 0, 0, 0, enterPressed, false);
      enterPressed = newValues[2];
    }
    password = await askPassword(ws);
    return password;
  }
  rl.close();

  const rl2 = createReadline();
  while (!enterPressed) {
    printOnScreenCoördinate(0, 6 + messageLines, 'Repeat password: ');
    if (repeat.length !== 0) {
      printOnScreenCoördinate(18, 6 + messageLines, '*'.repeat(repeat.length));
    }
    const newValues = await waitForUser(ws, rl2, 'password', 0, 0, 0, 0, enterPressed, false);
    enterPressed = newValues[2];
    repeat = newValues[5];
  }
  enterPressed = false;

  if (password !== repeat) {
    clearScreen();
    const rl3 = createReadline();
    while (!enterPressed) {
      setCursorTopLeft();
      console.log('Passwords did not match, press enter to try again!');
      const newValues = await waitForUser(ws, rl3, 'password', 0, 0, 0, 0, enterPressed, false);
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

export function checkSalt(username: string, salt: string | undefined, ws: WebSocket) {
  if (salt !== undefined) {
    void continueLogin(username, salt, ws);
  } else {
    // user does not exist if salt is undefined
    console.log('User does not exist. Please try again or register if you do not have an account yet.\n');
    startScreen(ws);
  }
}

function verifyEmail(email: string, ws: WebSocket) {
  const Otk = {
    email: email,
  };
  sendData(JSON.stringify(Otk), 'Otk', ws);
}

// returns 0 if user wants to cancel
export async function askOtk(): Promise<number> {
  const rl = createAsyncReadline();
  const input: string = await rl.question(
    'You received an email with a One Time Key, please input it here, leave empty to cancel: ',
  );
  rl.close();
  const otk = Number(input);
  if (input === '') {
    return 0;
  } else if (isNaN(otk) || otk < 100000 || otk > 999999) {
    console.log('Invalid input, please try again. Leave empty to cancel.');
    return askOtk();
  }
  return otk;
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
