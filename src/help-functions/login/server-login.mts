import { sendData } from '../type-parsing/data-parser.mjs';
import { Login, LoginResponse, Register } from '../type-parsing/protocol-types.mjs';
import type { User } from '../../database/interfaces.mjs';
import { Query } from '../../database/queries.mjs';
import type { IWebSocket } from '../../protocol/ws-interface.mjs';
import { ChatServer } from '../../chat-server/chat-server.mjs';
import { passwordCompare, passwordHash } from '../../password-hash/password-hash.mjs';

export function serverLogin(login: Login, chatServer: ChatServer, ws: IWebSocket, db: Query) {
  db.loadUsersAndChannels();
  const user = db.getUser(login.username);
  const loginResponse: LoginResponse = { goal: 'login', success: 'false', message: '' };
  if (user === undefined) {
    loginResponse.message = 'User does not exist.';
    sendData(JSON.stringify(loginResponse), 'LoginResponse', ws); //impossible to get to since addition of salt in login
    return;
  } else if (passwordCompare(login.password, user.hashed_pass)) {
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
      hashed_pass: passwordHash(register.password),
      salt: register.salt,
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: time,
    };
  } else {
    user = {
      user: register.username,
      username: register.nickname,
      hashed_pass: passwordHash(register.password),
      salt: register.salt,
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: time,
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
