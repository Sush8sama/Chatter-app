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
import { startScreen } from '../../chat-client-ui/ui-startscreen.mjs';
import { sendData } from '../type-parsing/data-parser.mjs';
import { Register, type Login, type Salt } from '../type-parsing/protocol-types.mjs';
import { fastHash, fastHashSalt } from '../../password-hash/fast-password-hash.mjs';
import { waitForUser } from '../../chat-client-ui/ui-utils.mjs';
import { clearScreen, printOnScreenCoördinate, setCursorTopLeft } from '../../chat-client-ui/ui-commands.mjs';

export async function login(ws: WebSocket) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  console.log('Please give your username and password.\n');
  const username = await rl.question('Username (email): ');
  getSalt(username, ws); //continues the login process
  rl.close();
}

export async function registerFunction(ws: WebSocket) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  // const input = await rl.question('Do you want to login, register or exit?: ');
  // if (input === 'login' || input === 'l') {
  //   const username = await rl.question('\nUsername (email): ');
  //   const passwordString = await rl.question('Password: ');
  //   const password = passwordHash(passwordString);
  //   const login: Login = {
  //     username: username,
  //     password: password,
  //   };
  //   rl.close();

  //   const symmetricKey = generateSymmetricKeyFromPasswordAndUserId(passwordString, username);
  //   setUserSymmetricKey(symmetricKey);

  //   sendData(JSON.stringify(login), 'Login', ws);
  // } else if (input === 'register' || input === 'r') {
  //   const accepted = await rl.question(
  //     '\nFor correct functioning of our application, we store some of your data, including your email adress. Do you agree? (y/n): ',
  //   );
  //   if (accepted !== 'y') {
  //     console.log('Registration aborted.');
  //     rl.close();
  //     return await ask(ws);
  //   }
  const accepted = await rl.question(
    '\nFor correct functioning of our application, we store some of your data, including your email adress.\nDo you agree? (y/n): ',
  );
  if (accepted === 'n' || accepted === 'no') {
    let enterPressed = false;
    while (!enterPressed) {
      clearScreen();
      setCursorTopLeft();
      console.log('Registration aborted');
      const newValues = await waitForUser(ws, rl, '', 0, 0, 0, 0, enterPressed);
      enterPressed = newValues[2];
    }
    clearScreen();
    rl.close();
    setCursorTopLeft();
    return registerFunction(ws);
  } else if (accepted !== 'y' && accepted !== 'yes') {
    let enterPressed = false;
    while (!enterPressed) {
      clearScreen();
      setCursorTopLeft();
      console.log('please type "y" or "n" \n');
      console.log('press enter to go back.');
      const newValues = await waitForUser(ws, rl, '', 0, 0, 0, 0, enterPressed);
      enterPressed = newValues[2];
    }
    clearScreen();
    rl.close();
    setCursorTopLeft();
    return registerFunction(ws);
  }

  rl.close();
  const username: string = await askEmail(ws);
  if (username === '') {
    clearScreen();
    setCursorTopLeft();
    return registerFunction(ws);
  }
  rl.close();
  const rlnick = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  let nickname = await rlnick.question('Nickname: ');
  while (nickname.length > 20 || nickname === '') {
    if (nickname.length > 20) {
      let enterPressed = false;
      while (!enterPressed) {
        clearScreen();
        setCursorTopLeft();
        console.log('Nickname has to be smaller than 20 characters');
        console.log('Press enter to try again');
        const newValues = await waitForUser(ws, rlnick, '', 0, 0, 0, 0, enterPressed);
        enterPressed = newValues[2];
      }
      clearScreen();
      setCursorTopLeft();
      return registerFunction(ws);
    }
    if (nickname === '') {
      let enterPressed = false;
      while (!enterPressed) {
        clearScreen();
        setCursorTopLeft();
        console.log("Nickname can't be empty");
        console.log('Press enter to try again');
        const newValues = await waitForUser(ws, rlnick, '', 0, 0, 0, 0, enterPressed);
        enterPressed = newValues[2];
      }
      clearScreen();
      setCursorTopLeft();
      return registerFunction(ws);
    }
    nickname = await rlnick.question('Nickname:\n');
  }
  rlnick.close();
  const password = await askPassword(ws);
  if (password === '') {
    console.log('');
    rl.close();
    return startScreen(ws);
  }
  const hashSalt = fastHashSalt(password);
  let hashPass;
  let salt;
  if (hashSalt && hashSalt[0] && hashSalt[1]) {
    hashPass = hashSalt[0];
    salt = hashSalt[1];
  } else {
    console.log('Unexpected error, please try again.');
    return startScreen(ws);
  }

  const keys = generateKeyPair();
  if (keys === undefined) {
    console.log('Error generating keys, please try again.');
    return startScreen(ws);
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
  rl.close();
  rlnick.close();
  sendData(JSON.stringify(register), 'Register', ws);
  return;
}

async function askEmail(ws: WebSocket): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const email = await rl.question('Please input your email, press enter to abort: ');
  if (email === '') {
    rl.close();
    return email;
  }
  if (!validate(email)) {
    let enterPressed = false;

    while (!enterPressed) {
      clearScreen();
      setCursorTopLeft();
      console.log('invalid email! Press enter to go back');
      const newValues = await waitForUser(ws, rl, '', 0, 0, 0, 0, enterPressed);
      enterPressed = newValues[2];
    }
    rl.close();
    return '';
  }
  rl.close();
  return email;
}

async function askPassword(ws: WebSocket): Promise<string> {
  printOnScreenCoördinate(0, 6, ' '.repeat(process.stdout.columns));
  printOnScreenCoördinate(0, 7, ' '.repeat(process.stdout.columns));
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  let enterPressed = false;
  let password = '';
  let repeat = '';

  while (!enterPressed) {
    printOnScreenCoördinate(0, 6, 'Please input your password, press enter to abort: ');
    if (password.length !== 0) {
      printOnScreenCoördinate(51, 6, '*'.repeat(password.length));
    }
    const newValues = await waitForUser(ws, rl, 'dynamic', 0, 0, 0, 0, enterPressed);
    enterPressed = newValues[2];
    password = newValues[3];
  }
  enterPressed = false;

  if (password === '') {
    rl.close();
    console.log('test');
    return password;
  }
  rl.close();

  const rl2 = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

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
      const newValues = await waitForUser(ws, rl3, 'dynamic', 0, 0, 0, 0, enterPressed);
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

export async function continueLogin(username: string, salt: string, ws: WebSocket) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  let enterPressed = false;
  let password = '';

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
  rl.close();

  const symmetricKey = generateSymmetricKeyFromPasswordAndUserId(password, username);
  setUserSymmetricKey(symmetricKey);

  sendData(JSON.stringify(login), 'Login', ws);
}

export async function invalidEmail(ws: WebSocket) {
  let enterPressed = false;
  // user does not exist if salt is undefined
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  while (!enterPressed) {
    clearScreen();
    setCursorTopLeft();
    console.log('User does not exist. Please try again or register if you do not have an account yet.\n');
    console.log('Press enter to exit');
    const newValues = await waitForUser(ws, rl, '', 0, 0, 0, 0, enterPressed);
    enterPressed = newValues[2];
  }
  enterPressed = false;
  startScreen(ws);
}
