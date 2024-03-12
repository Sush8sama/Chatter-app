import { sendData } from '../type-parsing/data-parser.mjs';
import { Login, LoginResponse, Register } from '../type-parsing/protocol-types.mjs';
import type { User } from '../../database/interfaces.mjs';
import { Query } from '../../database/queries.mjs';
import type { IWebSocket } from '../../protocol/ws-interface.mjs';
import { ChatServer } from '../../chat-server/chat-server.mjs';
import { passwordCompare, passwordHash } from '../../password-hash/password-hash.mjs';

export async function serverLogin(login: Login, chatServer: ChatServer, ws: IWebSocket, db: Query) {
  db.loadUsersAndChannels();
  const user = db.getUser(login.username);
  const loginResponse: LoginResponse = { goal: 'login', success: false, message: '' };
  if (user === undefined) {
    loginResponse.message = 'User does not exist.';
    sendData(JSON.stringify(loginResponse), 'LoginResponse', ws); //impossible to get to since addition of salt in login
    return;
  } else if (passwordCompare(login.password, user.hashed_pass)) {
    if (!chatServer.userOnline(login.username, ws)) {
      loginResponse.success = false;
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
      await db.saveUsersAndChannels();
      loginResponse.success = true;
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

export async function serverRegister(register: Register, chatServer: ChatServer, ws: IWebSocket, db: Query) {
  const date = new Date();
  const time = date.toUTCString();
  const loginResponse: LoginResponse = { goal: 'register', success: false, message: '' };
  let user: User;
  db.loadUsersAndChannels();
  if (db.getUser(register.username) !== undefined) {
    console.log('test');
    loginResponse.message = 'User already exists.';
    sendData(JSON.stringify(loginResponse), 'LoginResponse', ws);
    return;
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
    db.addKey(register.username, register.publicKey, 'public');
    db.addKey(register.username, register.privateKey, 'private');
    db.addKey(register.username, register.iv, 'iv');
  }
  db.addUser(user);
  await db.saveUsersAndChannels();
  loginResponse.success = true;
  if (!chatServer.userOnline(register.username, ws)) {
    loginResponse.message = 'Registration succesfull but login failed, returning to login page.'; // should never happen
  } else {
    loginResponse.message = 'Registration successful, you are logged in.';
  }
  sendData(JSON.stringify(loginResponse), 'LoginResponse', ws);
}
