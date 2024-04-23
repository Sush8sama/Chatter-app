// @author Lars Jacobs
// @Date  2023-11-22

import readline from 'readline/promises';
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
import { showLoginError, waitForUser } from '../../chat-client-ui/ui-utils.mjs';
import { clearScreen, printOnScreenCoördinate, setCursorTopLeft } from '../../chat-client-ui/ui-commands.mjs';
import { startScreen } from '../../chat-client-ui/ui-startscreen.mjs';

let currUsername = '';

export async function login(ws: WebSocket) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  console.log('Please give your username and password.\n');
  const username = await rl.question('Username (email): ');
  currUsername = username;
  getSalt(username, ws); //continues the login process
  rl.close();
}

export async function continueLogin(username: string, salt: string, ws: WebSocket) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  let enterPressed = false;
  let password = '';
  const message = 'password:';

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
    const newValues = await waitForUser(ws, rl, 'dynamic', 0, 0, 0, 0, enterPressed, false);
    enterPressed = newValues[2];
    password = newValues[4];
  }

  enterPressed = false;
  const hash = fastHash(password.concat(salt));
  const login: Login = {
    username: username,
    password: hash,
  };
  rl.close();

  const symmetricKey = generateSymmetricKeyFromPasswordAndUserId(password, username);
  setUserSymmetricKey(symmetricKey);

  sendData(JSON.stringify(login), 'Login', ws);
}

export async function registerFunction(ws: WebSocket) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  const accepted = await rl.question(
    '\nFor correct functioning of our application, we store some of your data, including your email adress.\nDo you agree? (y/n): ',
  );
  if (accepted === 'n' || accepted === 'no') {
    return await showLoginError(ws, rl, 'startscreen', 'Registration aborted.');
  } else if (accepted !== 'y' && accepted !== 'yes') {
    return await showLoginError(ws, rl, 'register', 'Please type "y" or "n".');
  }

  rl.close();
  const username: string = await askEmail(ws);
  if (username === '') {
    return;
  }
  currUsername = username;
  rl.close();
  const rlnick = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  let nickname = await rlnick.question('Nickname: ');
  while (nickname.length > 20 || nickname === '') {
    if (nickname.length > 20) {
      return await showLoginError(ws, rlnick, 'register', 'Nickname must be shorter than 20 characters');
    }
    if (nickname === '') {
      return await showLoginError(ws, rlnick, 'startscreen', 'No nickname entered.');
    }
    nickname = await rlnick.question('Nickname:\n');
  }
  rlnick.close();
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
    return await showLoginError(ws, rlnick, 'startscreen', 'Unexpected error, please try again.');
  }
  verifyEmail(username, ws);
  const otk = await askOtk();
  if (otk === 0) {
    startScreen(ws);
    return;
  }
  const keys = generateKeyPair();
  if (keys === undefined) {
    return await showLoginError(ws, rlnick, 'startscreen', 'Error generating keys, please try again.');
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
  rl.close();
  rlnick.close();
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
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const email = await rl.question('Please input your email: ');
  if (email === '') {
    await showLoginError(ws, rl, 'startscreen', 'No email entered.');
    return email;
  }
  if (!validate(email)) {
    await showLoginError(ws, rl, 'register', 'Not a valid email.');
    return '';
  }
  rl.close();
  return email;
}

async function askPassword(
  ws: WebSocket,
  message: string = 'Please input your password. Your password must be at least 8 characters long and contain at least one uppercase letter, one special character and one number:',
): Promise<string> {
  printOnScreenCoördinate(0, 6, ' '.repeat(process.stdout.columns));
  printOnScreenCoördinate(0, 7, ' '.repeat(process.stdout.columns));
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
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
    printOnScreenCoördinate(0, 6, message);
    if (password.length !== 0) {
      printOnScreenCoördinate(bottomLen + 1, 5 + messageLines, '*'.repeat(password.length));
    }
    const newValues = await waitForUser(ws, rl, 'dynamic', 0, 0, 0, 0, enterPressed, false);
    enterPressed = newValues[2];
    password = newValues[4];
  }
  enterPressed = false;

  const rlempty = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  if (password === '') {
    clearScreen();
    await showLoginError(ws, rlempty, 'startscreen', 'No password entered');
    return password;
  }
  if (password.length < 8) {
    clearScreen();
    message = 'Password must be at least 8 characters long.\n';
    rlempty.close();
    rl.close();
    return (password = await askPassword(ws, message));
  }
  const passwordRegex = /^(?=.*[A-Z])(?=.*[?!@#$%^&*])(?=.*[0-9]).+$/;
  if (!passwordRegex.test(password)) {
    clearScreen();
    message = 'Password must contain at least one uppercase letter, one special character and one number.\n';
    rlempty.close();
    rl.close();
    return (password = await askPassword(ws, message));
  }
  rlempty.close();
  rl.close();

  const rl2 = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  while (!enterPressed) {
    printOnScreenCoördinate(0, 6 + messageLines, 'Repeat password: ');
    if (repeat.length !== 0) {
      printOnScreenCoördinate(18, 6 + messageLines, '*'.repeat(repeat.length));
    }
    const newValues = await waitForUser(ws, rl2, 'dynamic', 0, 0, 0, 0, enterPressed, false);
    enterPressed = newValues[2];
    repeat = newValues[4];
  }
  enterPressed = false;
  rl2.close();

  const rl3 = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  if (password !== repeat) {
    clearScreen();
    while (!enterPressed) {
      setCursorTopLeft();
      console.log('Passwords did not match, press enter to try again!');
      const newValues = await waitForUser(ws, rl3, 'dynamic', 0, 0, 0, 0, enterPressed, false);
      enterPressed = newValues[2];
    }
    rl3.close();
    repeat = await askPassword(ws);
    return repeat;
  } else {
    rl3.close();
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
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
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
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  await showLoginError(
    ws,
    rl,
    'startscreen',
    'User does not exist. Please try again or register if you do not have an account yet.',
  );
}

export function getUsername() {
  return currUsername;
}
