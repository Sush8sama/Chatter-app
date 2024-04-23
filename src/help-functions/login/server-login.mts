// @author Lars Jacobs
// @Date  2024-03-12

import { sendData } from '../type-parsing/data-parser.mjs';
import { Login, LoginResponse, Otk, Register, Salt } from '../type-parsing/protocol-types.mjs';
import type { User } from '../../database/interfaces.mjs';
import { Query } from '../../database/queries.mjs';
import type { IWebSocket } from '../../protocol/ws-interface.mjs';
import { ChatServer } from '../../chat-server/chat-server.mjs';
import { passwordCompare, passwordHash } from '../../password-hash/password-hash.mjs';
import { sendCustomMailEmail } from '../../send-mail/send-mail.mjs';
import crypto from 'crypto';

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
  const loginResponse: LoginResponse = { goal: 'register', success: false, message: '' };
  db.loadUsersAndChannels();
  if (db.getUser(register.username) !== undefined) {
    loginResponse.message = 'User already exists.';
    sendData(JSON.stringify(loginResponse), 'LoginResponse', ws);
    return;
  } else if (register.otk !== chatServer.getOtk(register.username)) {
    rejectOtk(register, chatServer, ws);
  } else {
    chatServer.removeTmpReg(register.username);
    await continueServerRegister(register, chatServer, ws, db);
  }
}

async function continueServerRegister(register: Register, chatServer: ChatServer, ws: IWebSocket, db: Query) {
  const loginResponse: LoginResponse = { goal: 'register', success: false, message: '' };
  const date = new Date();
  const time = date.toUTCString();
  db.loadUsersAndChannels();
  const user: User = {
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

function rejectOtk(register: Register, chatServer: ChatServer, ws: IWebSocket) {
  const loginResponse: LoginResponse = {
    goal: 'wrong_otk',
    success: false,
    username: register.username,
    message: 'Wrong otk, please try again.',
  };
  chatServer.addTmpReg(register);
  sendData(JSON.stringify(loginResponse), 'LoginResponse', ws);
  return;
}

export function getSalt(username: string, salt: string | undefined, ws: IWebSocket, db: Query): void {
  db.loadUsersAndChannels();
  const user = db.getUser(username);
  if (user !== undefined) {
    const s: Salt = { username: username, salt: user.salt };
    sendData(JSON.stringify(s), 'Salt', ws);
  } else {
    const s: Salt = { username: username };
    sendData(JSON.stringify(s), 'Salt', ws);
  }
}

export async function verifyEmail(otkObject: Otk, chatServer: ChatServer, ws: IWebSocket, db: Query) {
  const email = otkObject.email;
  if (otkObject.otk === undefined) {
    sendOtk(email, chatServer);
  } else {
    if (chatServer.getTmpReg(email) === undefined) {
      db.loadUsersAndChannels();
      if (db.getUser(email) !== undefined) {
        //user already exists
        const loginResponse: LoginResponse = {
          goal: 'register',
          success: false,
          message: 'User already exists.',
        };
        sendData(JSON.stringify(loginResponse), 'LoginResponse', ws);
      } else {
        //otk has expired
        const loginResponse: LoginResponse = {
          goal: 'expired_otk',
          success: false,
          message: 'Otk expired or invalid email, a new mail has been sent to: ' + email,
          username: email,
        };
        sendOtk(email, chatServer);
        sendData(JSON.stringify(loginResponse), 'LoginResponse', ws);
      }
    } else {
      //otk is present but was entered wrong
      const register = chatServer.getTmpReg(email);
      if (register === undefined) {
        console.log('register is undefined');
        //error
        const loginResponse: LoginResponse = {
          goal: 'register',
          success: false,
          message: 'Unexpected error.',
        };
        sendData(JSON.stringify(loginResponse), 'LoginResponse', ws);
      } else {
        // check otk
        const otk = otkObject.otk;
        if (otk === chatServer.getOtk(email)) {
          // otk is correct
          chatServer.removeTmpReg(email);
          await continueServerRegister(register, chatServer, ws, db);
        } else rejectOtk(register, chatServer, ws); //otk is wrong again
      }
    }
  }
}

function sendOtk(email: string, chatServer: ChatServer) {
  const otk: number = crypto.randomInt(100000, 999999); //thx wouter
  chatServer.setOtk(email, otk);
  sendCustomMailEmail(email, 'HeeHaw email verification', emailHtml(otk));
}

function emailHtml(otk: number): string {
  return (
    '<!doctype html>' +
    '<html lang="en">' +
    '<head>' +
    '<meta charset="UTF-8" />' +
    '<title>Email Example</title>' +
    '</style>' +
    '</head>' +
    '<body>' +
    '<h1>Verify your email address</h1>' +
    '<p>Please verify your email using the following code:</p>' +
    '<div style="font-size: larger;">' +
    '<br>' +
    otk +
    '</div>' +
    '</body>' +
    '</html>'
  );
}
