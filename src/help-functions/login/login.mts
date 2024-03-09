// @author Lars Jacobs
// @Date  2023-11-22

import readline from 'readline/promises';
import type { WebSocket } from 'ws';
import { validate } from 'email-validator';

import { generateKeyPair } from '../crypto/asymmetric-encryption.mjs';
import { setUserPrivateKey, setUserSymmetricKey } from '../../chat-client/chat-client.mjs';
import {
  encryptDataSymmetric,
  generateIV,
  generateSymmetricKeyFromPasswordAndUserId,
} from '../crypto/symmetric-encryption.mjs';

import { startScreen } from '../../chat-client-ui/ui-startscreen.mjs';
import { sendData } from '../type-parsing/data-parser.mjs';
import type { Login, Register, Salt } from '../type-parsing/protocol-types.mjs';
import { fastHash, fastHashSalt } from '../../password-hash/fast-password-hash.mjs';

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

export async function register(ws: WebSocket) {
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
  if (accepted !== 'y') {
    console.log('Registration aborted.');
    rl.close();
    return startScreen(ws);
  }
  rl.close();
  const username: string = await askEmail();
  if (username === '') {
    console.log('');
    return startScreen(ws);
  }
  const rlnick = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  let nickname = await rlnick.question('Nickname: ');
  while (nickname.length > 20 || nickname === '') {
    if (nickname.length > 20) {
      console.log(`Invalid nickname. Nickname can be at most 20 characters long.`);
    }
    if (nickname === '') {
      console.log(`No nickname chosen.`);
    }
    nickname = await rlnick.question('Nickname:\n');
  }
  rlnick.close();
  const password = await askPassword();
  if (password === '') {
    console.log('');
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
  sendData(JSON.stringify(register), 'Register', ws);
}

async function askEmail(): Promise<string> {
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
    console.log('Invalid email!');
    rl.close();
    return await askEmail();
  }
  rl.close();
  return email;
}

async function askPassword(): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const password = await rl.question('Please input your password, press enter to abort: ');
  if (password === '') {
    rl.close();
    return password;
  }
  const repeat = await rl.question('Repeat password: ');
  if (repeat !== '' && password !== repeat) {
    console.log('Passwords do not match!');
    rl.close();
    return await askPassword();
  }
  rl.close();
  return repeat;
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
  const password = await rl.question('Password: ');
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
