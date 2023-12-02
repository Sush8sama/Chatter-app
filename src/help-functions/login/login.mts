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

// TODO: store hashed pasword as number?
// dont print connecting after exit
// update self destruct time?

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
  if (input === 'login') {
    const username = await rl.question('\nUsername (email): ');
    const passwordString = await rl.question('Password: ');
    const password = passwordHash(passwordString);
    const login: Login = {
      username: username,
      password: password,
    };
    rl.close();
    sendData(JSON.stringify(login), 'Login', ws);
  } else if (input === 'register') {
    let username: string = await rl.question('\nUsername (email): ');
    while (username.length > 30 || username === '') {
      if (username.length > 30) {
        console.log(`Invalid username. Username can be at most 30 characters long.\n`);
      } else if (username === '') {
        console.log(`Invalid username. Username must be at least 1 character long.\n`);
      }
      username = await rl.question('Username (email): ');
    }
    let nickname = await rl.question("Nickname (press enter if you don't want a nickname): ");
    while (nickname.length > 20) {
      nickname = await rl.question("Nickname (press enter if you don't want a nickname): ");
      if (nickname.length > 20) {
        console.log(`Invalid nickname. Nickname can be at most 20 characters long.`);
      }
    }
    rl.close();
    const passwordString = await askPassword();
    if (passwordString === '') {
      console.log('');
      return await ask(ws);
    }
    const password = passwordHash(passwordString);
    let register: Register;
    if (nickname === '') {
      register = {
        username: username,
        password: password,
      };
    } else {
      register = {
        username: username,
        password: password,
        nickname: nickname,
      };
    }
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
      user.last_seen = new Date(Date.now()).toUTCString();
      db.updateUser(user);
      db.saveUsersAndChannels();
      loginResponse.success = 'true';
      loginResponse.message = 'Login successful.';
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
  // self destroy in 1 year
  const selfDestructDate = new Date(date.getFullYear() + 1, date.getMonth(), date.getDate());
  const selfDestructTime = selfDestructDate.toUTCString();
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
      last_seen: time,
      self_destruct: selfDestructTime,
    };
  } else {
    user = {
      user: register.username,
      username: register.nickname,
      hashed_pass: register.password.toString(),
      channels: [],
      friends: [],
      friend_requests: [],
      last_seen: time,
      self_destruct: selfDestructTime,
    };
  }
  db.addUser(user);
  db.saveUsersAndChannels();
  loginResponse.success = 'true';
  if (!chatServer.userOnline(register.username, ws)) {
    loginResponse.message = 'Registration succesfull but login failed, returning to login page.'; // should never happen
  } else {
    loginResponse.message = 'Registration successful, you are logged in.';
  }
  sendData(JSON.stringify(loginResponse), 'LoginResponse', ws);
}
