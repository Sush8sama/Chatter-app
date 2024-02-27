// author: Lars Jacobs
// date: 2023-11-26

import { expect, describe, it, vi, afterAll } from 'vitest';
import { DummyWebSocket, MockWebSocketServer } from '../../protocol/__mock__/ws-mock.mjs';
import { ChatServer } from '../../chat-server/chat-server.mjs';
import { typeList, type Register, LoginResponse, Login } from '../type-parsing/protocol-types.mjs';
import { serverLogin, serverRegister } from './login.mjs';
import path from 'path';
import { Query } from '../../database/queries.mjs';
import type { User } from '../../database/interfaces.mjs';

const fakeURL = 'ws://fake-url-1';
const wss = new MockWebSocketServer(fakeURL);
const chatServer = new ChatServer(wss);
const ws = new DummyWebSocket(fakeURL);

const projectLocation = path.resolve('.').split('team-07')[0];
if (projectLocation === undefined) throw new Error('Project location not found');
let clientChannelsPath = '';
let messagesPath = '';
let filePath = '';
if (__filename.endsWith('.mjs')) {
  clientChannelsPath = path.join(
    projectLocation,
    'team-07',
    'database-files',
    'database-test',
    'database-user-logintest.json',
  );
  messagesPath = path.join(projectLocation, 'team-07', 'database-files', 'database-test', 'database-messages-test-js');
  filePath = path.join(projectLocation, 'team-07', 'database-files', 'database-test', 'database-shared-files-test-js');
} else {
  clientChannelsPath = path.join(
    projectLocation,
    'team-07',
    'database-files',
    'database-test',
    'database-user-logintest2.json',
  );
  messagesPath = path.join(projectLocation, 'team-07', 'database-files', 'database-test', 'database-messages-test-ts');
  filePath = path.join(projectLocation, 'team-07', 'database-files', 'database-test', 'database-shared-files-test-ts');
}
const db = new Query(clientChannelsPath, messagesPath, filePath);

const wsSpy = vi.spyOn(ws, 'send');

const user1: User = {
  user: '$test1$',
  hashed_pass: '123',
  channels: [],
  friends: [],
  friend_requests: [],
  invites: [],
  last_seen: new Date().toUTCString(),
};

const user2: User = {
  user: '$test2$',
  username: '$test2$',
  hashed_pass: '123',
  channels: [],
  friends: [],
  friend_requests: [],
  invites: [],
  last_seen: new Date().toUTCString(),
};

//connect, ask and askpassword are not tested due to the difficulty of simulating user input
//this code can be tested manually
//also, this code is not very complex and can be evaluated by inspection
//and these functions are not used in the chatserver, so any errors would only cause local (clientside) problems

afterAll(() => {
  chatServer.userOffline(user1.user);
  chatServer.userOffline(user2.user);
  db.removeUser(user1.user);
  db.removeUser(user2.user);
  db.saveUsersAndChannels();
  db.removeKey(user1.user, 'public');
  db.removeKey(user1.user, 'private');
  db.removeKey(user1.user, 'iv');
  db.removeKey(user2.user, 'public');
  db.removeKey(user2.user, 'private');
  db.removeKey(user2.user, 'iv');
});

describe('serverRegister', () => {
  const typeNumber = typeList.indexOf('LoginResponse');
  const register1: Register = {
    username: user1.user,
    password: Number(user1.hashed_pass),
    nickname: user1.username,
    publicKey: '',
    privateKey: '',
    iv: '',
  };
  const register2: Register = {
    username: user2.user,
    password: Number(user2.hashed_pass),
    nickname: user2.username,
    publicKey: '',
    privateKey: '',
    iv: '',
  };
  it('Register without nickname', () => {
    const loginResponse: LoginResponse = {
      goal: 'register',
      success: 'true',
      message: 'Registration successful, you are logged in.',
    };
    const expected = Buffer.concat([
      Buffer.from(String.fromCharCode(typeNumber)),
      Buffer.from(JSON.stringify(loginResponse)),
    ]);
    expect(() => {
      db.removeUser(user1.user);
      serverRegister(register1, chatServer, ws, db);
    }).toThrow('Send method on mockws not implemented.');
    expect(wsSpy).toHaveBeenCalledWith(expected);
  });
  it('Register with nickname', () => {
    const loginResponse: LoginResponse = {
      goal: 'register',
      success: 'true',
      message: 'Registration successful, you are logged in.',
    };
    const expected = Buffer.concat([
      Buffer.from(String.fromCharCode(typeNumber)),
      Buffer.from(JSON.stringify(loginResponse)),
    ]);
    expect(() => {
      db.removeUser(user2.user);
      serverRegister(register2, chatServer, ws, db);
    }).toThrow('Send method on mockws not implemented.');
    expect(wsSpy).toHaveBeenCalledWith(expected);
  });
  it('User already exists', () => {
    const loginResponse: LoginResponse = {
      goal: 'register',
      success: 'false',
      message: 'User already exists.',
    };
    const expected = Buffer.concat([
      Buffer.from(String.fromCharCode(typeNumber)),
      Buffer.from(JSON.stringify(loginResponse)),
    ]);
    expect(() => {
      db.addUser(user1);
      serverRegister(register1, chatServer, ws, db);
    }).toThrow('Send method on mockws not implemented.');
    expect(wsSpy).toHaveBeenCalledWith(expected);
  });
});

//TODO remove users from db

describe('serverLogin', () => {
  it('removes users', () => {
    chatServer.userOffline(user1.user);
    chatServer.userOffline(user2.user);
    db.removeUser(user1.user);
    db.removeUser(user2.user);
  });
  const typeNumber = typeList.indexOf('LoginResponse');
  const login1: Login = {
    username: user1.user,
    password: Number(user1.hashed_pass),
  };
  it('User does not exist', () => {
    const loginResponse: LoginResponse = {
      goal: 'login',
      success: 'false',
      message: 'User does not exist.',
    };
    const expected = Buffer.concat([
      Buffer.from(String.fromCharCode(typeNumber)),
      Buffer.from(JSON.stringify(loginResponse)),
    ]);
    expect(() => {
      const login3: Login = {
        username: 'nonexistentuser',
        password: Number(user1.hashed_pass),
      };
      serverLogin(login3, chatServer, ws, db);
    }).toThrow('Send method on mockws not implemented.');
    expect(wsSpy).toHaveBeenCalledWith(expected);
  });
  it('Succesfull login', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    user1.last_seen = yesterday.toUTCString();
    db.addUser(user1);
    const loginResponse: LoginResponse = {
      goal: 'login',
      success: 'true',
      message: 'Login successful.',
      privateKey: '',
      iv: '',
    };
    const expected = Buffer.concat([
      Buffer.from(String.fromCharCode(typeNumber)),
      Buffer.from(JSON.stringify(loginResponse)),
    ]);
    expect(() => {
      db.addUser(user1);
      chatServer.userOffline(user1.user);
      serverLogin(login1, chatServer, ws, db);
    }).toThrow('Send method on mockws not implemented.');
    expect(wsSpy).toHaveBeenCalledWith(expected);
    expect(db.getUser(user1.user)?.last_seen).not.toEqual(user1.last_seen);

    expect(
      Math.abs(new Date(db.getUser(user1.user)?.last_seen ?? '').getTime() - new Date(new Date()).getTime()),
    ).toBeLessThan(2001);
  });
  it('User already logged in', () => {
    const loginResponse: LoginResponse = {
      goal: 'login',
      success: 'false',
      message: 'User already logged in.',
    };
    const expected = Buffer.concat([
      Buffer.from(String.fromCharCode(typeNumber)),
      Buffer.from(JSON.stringify(loginResponse)),
    ]);
    expect(() => {
      db.addUser(user1);
      chatServer.userOnline(user1.user, ws);
      serverLogin(login1, chatServer, ws, db);
    }).toThrow('Send method on mockws not implemented.');
    expect(wsSpy).toHaveBeenCalledWith(expected);
  });
  it('Wrong password', () => {
    db.addUser(user2);
    const login2: Login = {
      username: user2.user,
      password: 69,
    };
    const loginResponse: LoginResponse = {
      goal: 'login',
      success: 'false',
      message: 'Wrong password.',
    };
    const expected = Buffer.concat([
      Buffer.from(String.fromCharCode(typeNumber)),
      Buffer.from(JSON.stringify(loginResponse)),
    ]);
    expect(() => {
      serverLogin(login2, chatServer, ws, db);
    }).toThrow('Send method on mockws not implemented.');
    expect(wsSpy).toHaveBeenCalledWith(expected);
  });
});
