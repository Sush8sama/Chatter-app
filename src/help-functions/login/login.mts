// @author Lars Jacobs
// @Date  2023-11-22

import readline from 'readline/promises';
import { sendData } from '../type-parsing/data-parser.mjs';
import type { WebSocket } from 'ws';
import { Login, LoginResponse, Register } from '../type-parsing/protocol-types.mjs';
import type { User } from '../../database/interfaces.mjs';
import { Query } from '../../database/queries.mjs';
import { passwordHash } from '../../Password-Hash/password-hash.mjs';
import type { IWebSocket } from '../../protocol/ws-interface.mjs';
import { ChatServer } from '../../chat-server/chat-server.mjs';
import { validate } from 'email-validator';
import { generateKeyPair } from '../crypto/asymmetric-encryption.mjs';
import { setUserPrivateKey, setUserSymmetricKey } from '../../chat-client/chat-client.mjs';
import {
  encryptDataSymmetric,
  generateIV,
  generateSymmetricKeyFromPasswordAndUserId,
} from '../crypto/symmetric-encryption.mjs';

export async function connect(ws: WebSocket): Promise<Error | void> {
  console.log('\n\x1b[1m%s\x1b[0m', 'Welcome to the team 07 chatapp!');
  return await ask(ws);
}

async function ask(ws: WebSocket): Promise<Error | void> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const input = await rl.question('Do you want to login, register or exit?: ');
  if (input === 'login' || input === 'l') {
    const username = await rl.question('\nUsername (email): ');
    const passwordString = await rl.question('Password: ');
    const password = passwordHash(passwordString);
    const login: Login = {
      username: username,
      password: password,
    };
    rl.close();

    const symmetricKey = generateSymmetricKeyFromPasswordAndUserId(passwordString, username);
    setUserSymmetricKey(symmetricKey);

    sendData(JSON.stringify(login), 'Login', ws);
  } else if (input === 'register' || input === 'r') {
    const accepted = await rl.question(
      '\nFor correct functioning of our application, we store some of your data, including your email adress. Do you agree? (y/n): ',
    );
    if (accepted !== 'y') {
      console.log('Registration aborted.');
      rl.close();
      return await ask(ws);
    }
    rl.close();
    const username: string = await askEmail();
    if (username === '') {
      console.log('');
      return await ask(ws);
    }
    const rlnick = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    let nickname = await rlnick.question('Nickname:\n');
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
    const passwordString = await askPassword();
    if (passwordString === '') {
      console.log('');
      return await ask(ws);
    }
    const password = passwordHash(passwordString);

    // const userId = username;
    // const keys = await generateKeyPair(userId);
    const keys = generateKeyPair();
    if (keys === undefined) {
      console.log('Error generating keys');
      return await ask(ws);
    }
    setUserPrivateKey(keys.privateKey);

    const iv = generateIV();
    const symmetricKey = generateSymmetricKeyFromPasswordAndUserId(passwordString, username);
    const encryptedPrivateKey = encryptDataSymmetric(symmetricKey, iv, Buffer.from(keys.privateKey));

    const register: Register = {
      username: username,
      password: password,
      nickname: nickname,
      publicKey: keys.publicKey,
      privateKey: encryptedPrivateKey.toString('base64'),
      iv: iv.toString('base64'),
    };
    sendData(JSON.stringify(register), 'Register', ws);
  } else if (input === 'exit') {
    rl.close();
    ws.close();
    return Error('connect aborted by user');
  } else {
    let sum = 0;
    for (const character of input) sum += parseInt(character.charCodeAt(0).toString(2), 2);
    if (sum === 633) console.log('Nice!');
    else {
      console.log('Invalid input!');
    }
    rl.close();
    return await ask(ws);
  }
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

export function serverLogin(login: Login, chatServer: ChatServer, ws: IWebSocket, db: Query) {
  db.loadUsersAndChannels();
  const user = db.getUser(login.username);
  const loginResponse: LoginResponse = { goal: 'login', success: 'false', message: '' };
  if (user === undefined) {
    loginResponse.message = 'User does not exist.';
    sendData(JSON.stringify(loginResponse), 'LoginResponse', ws);
    return;
  } else if (user.hashed_pass === login.password.toString()) {
    if (!chatServer.userOnline(login.username, ws)) {
      loginResponse.success = 'false';
      loginResponse.message = 'User already logged in.';
    } else {
      const privateKey = db.getKey(login.username, 'private');
      const iv = db.getKey(login.username, 'iv');
      if (privateKey === undefined || iv === undefined) {
        loginResponse.message = 'Error getting private key and iv.';
        sendData(JSON.stringify(loginResponse), 'LoginResponse', ws);
        return;
      }
      user.last_seen = new Date(Date.now()).toUTCString();
      db.updateUser(user);
      db.saveUsersAndChannels();
      loginResponse.success = 'true';
      loginResponse.message = 'Login successful.';
      loginResponse.privateKey = privateKey;
      loginResponse.iv = iv;
    }
    sendData(JSON.stringify(loginResponse), 'LoginResponse', ws);
    return;
  } else {
    loginResponse.message = 'Wrong password.';
    sendData(JSON.stringify(loginResponse), 'LoginResponse', ws);
    return;
  }
}

export function serverRegister(register: Register, chatServer: ChatServer, ws: IWebSocket, db: Query) {
  const date = new Date();
  const time = date.toUTCString();
  const loginResponse: LoginResponse = { goal: 'register', success: 'false', message: '' };
  let user: User;
  db.loadUsersAndChannels();
  if (db.getUser(register.username) !== undefined) {
    console.log('test');
    loginResponse.message = 'User already exists.';
    sendData(JSON.stringify(loginResponse), 'LoginResponse', ws);
    return;
  } else if (register.nickname === undefined) {
    user = {
      user: register.username,
      hashed_pass: register.password.toString(),
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: time,
    };
    db.addKey(register.username, register.publicKey, 'public');
    db.addKey(register.username, register.privateKey, 'private');
    db.addKey(register.username, register.iv, 'iv');
  } else {
    user = {
      user: register.username,
      username: register.nickname,
      hashed_pass: register.password.toString(),
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: time,
    };
    db.addKey(register.username, register.publicKey, 'public');
    db.addKey(register.username, register.privateKey, 'private');
    db.addKey(register.username, register.iv, 'iv');
  }
  db.addUser(user);
  db.saveUsersAndChannels();
  loginResponse.success = 'true';
  if (!chatServer.userOnline(register.username, ws)) {
    loginResponse.message = 'Registration successful but login failed, returning to login page.'; // should never happen
  } else {
    loginResponse.message = 'Registration successful, you are logged in.';
  }
  sendData(JSON.stringify(loginResponse), 'LoginResponse', ws);
}
