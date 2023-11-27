// @author Wouter Lambrecht, Luna Mei Baeyens
// @date 2023-11-07

import { expect, describe, it, afterAll } from 'vitest';

import { MockWebSocketServer, MockIWebSocket, DummyWebSocket } from '../../protocol/__mock__/ws-mock.mjs';
import {
  typeList,
  type Test,
  UserInfo,
  ChannelInfoSchema,
  MessageInfo,
  ChannelResponse,
  Login,
  Register,
  LoginResponse,
} from './protocol-types.mjs';
import { parseMessageFromClient, parseMessageFromServer, preParseMessage, sendData } from './data-parser.mjs';
import { ChatServer } from '../../chat-server/chat-server.mjs';
import { Query } from '../../database/queries.mjs';

const test: Test = {
  data: 'data',
};
const objectString = JSON.stringify(test);
const typeNumber = typeList.indexOf('Test');
const testcommandbyte = Buffer.from(String.fromCharCode(typeNumber));
const testBytes = Buffer.concat([testcommandbyte, Buffer.from(objectString)]);
const fakeURL = 'ws://fake-url-1';
const wss = new MockWebSocketServer(fakeURL);
const chatServer = new ChatServer(wss);
const iws = new MockIWebSocket(fakeURL, 'client-1');
const ws = new DummyWebSocket(fakeURL);

describe('Data parser', () => {
  //This must be the first test, otherwise the index for the server data is wrong!
  it('Send Test data to the server in the correct format', () => {
    const iws = new MockIWebSocket(fakeURL, 'client-1');
    sendData(objectString, 'Test', iws);
    const expected = testBytes;
    expect(wss.data[0]).toEqual(expected); //HERE
  });
  it('Processes raw data and separates the type and message', () => {
    const result = preParseMessage(testBytes);
    expect(result).toEqual(['Test', '{"data":"data"}']);
  });
  it('Preparse throws error when type is not found', () => {
    const wrongBytes = Buffer.concat([Buffer.from(String.fromCharCode(255)), Buffer.from(objectString)]);
    expect(() => {
      preParseMessage(wrongBytes);
    }).toThrow();
  });
  it('Preparse throws error when first byte is undefined', () => {
    const wrongBytes = Buffer.from([]);
    expect(() => {
      preParseMessage(wrongBytes);
    }).toThrow();
  });
});

describe('Case tests', () => {
  it('Server receives Test data from client', () => {
    expect(() => {
      parseMessageFromClient(testBytes, chatServer, ws);
    }).not.toThrow();
    expect(() => {
      parseMessageFromServer(testBytes, ws);
    }).not.toThrow();
  });
  it('login request from client', () => {
    const login: Login = {
      username: 'lol',
      password: 123,
    };
    const loginCommandByte = Buffer.from(String.fromCharCode(typeList.indexOf('Login')));
    const loginBytes = Buffer.concat([loginCommandByte, Buffer.from(JSON.stringify(login))]);
    expect(() => {
      parseMessageFromClient(loginBytes, chatServer, ws);
    }).toThrow('Send method on mockws not implemented.'); //sufficent to test that sendData is called
  });
  it('register request from client', () => {
    const register: Register = {
      username: 'lol',
      password: 123,
      nickname: 'haha',
    };
    const registerCommandByte = Buffer.from(String.fromCharCode(typeList.indexOf('Register')));
    const registerBytes = Buffer.concat([registerCommandByte, Buffer.from(JSON.stringify(register))]);
    expect(() => {
      parseMessageFromClient(registerBytes, chatServer, ws);
    }).toThrow('Send method on mockws not implemented.'); //sufficent to test that sendData is called
  });
  it('login response from server', () => {
    const loginResponse: LoginResponse = {
      goal: 'login',
      success: 'true',
      message: 'test',
    };
    const loginResponseCommandByte = Buffer.from(String.fromCharCode(typeList.indexOf('LoginResponse')));
    const loginResponseBytes = Buffer.concat([loginResponseCommandByte, Buffer.from(JSON.stringify(loginResponse))]);
    expect(() => {
      parseMessageFromServer(loginResponseBytes, ws);
    }).not.toThrow();
    const result = parseMessageFromServer(loginResponseBytes, ws);
    const expected = loginResponse.goal + '$$' + loginResponse.success + '$$' + loginResponse.message;
    expect(result).toEqual(expected);
  });
  it('throws error when no case is found', () => {
    expect(() => {
      const wrongBytes = Buffer.concat([
        Buffer.from(String.fromCharCode(typeList.indexOf('Not_Implemented'))),
        Buffer.from(objectString),
      ]);
      parseMessageFromClient(wrongBytes, chatServer, ws);
    }).toThrow('No case implemented for case: Not_Implemented');
    expect(() => {
      const wrongBytes = Buffer.concat([
        Buffer.from(String.fromCharCode(typeList.indexOf('Not_Implemented'))),
        Buffer.from(objectString),
      ]);
      parseMessageFromServer(wrongBytes, ws);
    }).toThrow('No case implemented for case: Not_Implemented');
  });
});

describe('Data parser', () => {
  it('Send Test data to the server in the correct format', () => {
    const ws = new MockIWebSocket(fakeURL, 'client-1');
    sendData(objectString, 'Test', ws);
    const expected = testBytes;
    expect(wss.data[0]).toEqual(expected);
  });

  it('Processes raw data and separates the type and message', () => {
    const result = preParseMessage(testBytes);
    expect(result).toEqual(['Test', '{"data":"data"}']);
  });

  it('Preparse throws error when type is not found', () => {
    const wrongBytes = Buffer.concat([Buffer.from(String.fromCharCode(255)), Buffer.from(objectString)]);
    expect(() => {
      preParseMessage(wrongBytes);
    }).toThrow();
  });

  it('Preparse throws error when first byte is undefined', () => {
    const wrongBytes = Buffer.from([]);
    expect(() => {
      preParseMessage(wrongBytes);
    }).toThrow();
  });
});

describe('Data parser test for UserInfo', () => {
  const userInfo: UserInfo = 'test1234567876543212345678';
  const objectString = JSON.stringify(userInfo);
  const typeNumber = typeList.indexOf('UserInfo');
  const testcommandbyte = Buffer.from(String.fromCharCode(typeNumber));
  const testBytes = Buffer.concat([testcommandbyte, Buffer.from(objectString)]);
  it('Send UserInfo data to the server in the correct format', () => {
    const ws = new MockIWebSocket(fakeURL, 'client-2');
    sendData(objectString, 'UserInfo', ws);
    const expected = testBytes;
    expect(wss.data[wss.data.length - 1]).toEqual(expected);
  });
  it('Processes raw data and separates the type and message', () => {
    const result = preParseMessage(testBytes);
    expect(result).toEqual(['UserInfo', '"test1234567876543212345678"']);
  });
  it('Server receives UserInfo data from client', () => {
    expect(() => {
      parseMessageFromClient(testBytes, chatServer, ws);
    }).not.toThrow();
  });
});

describe('Data parser test for ChannelInfoSchema', () => {
  const channelInfoSchema: ChannelInfoSchema = {
    channelName: 'channel',
    channelID: 'channelID',
    user: '',
    action: 'test',
  };
  const objectString = JSON.stringify(channelInfoSchema);
  const typeNumber = typeList.indexOf('ChannelInfoSchema');
  const testcommandbyte = Buffer.from(String.fromCharCode(typeNumber));
  const testBytes = Buffer.concat([testcommandbyte, Buffer.from(objectString)]);
  it('Send ChannelInfoSchema data to the server in the correct format', () => {
    const ws = new MockIWebSocket(fakeURL, 'client-2');
    sendData(objectString, 'ChannelInfoSchema', ws);
    const expected = testBytes;
    expect(wss.data[wss.data.length - 1]).toEqual(expected);
  });
  it('Processes raw data and separates the type and message', () => {
    const result = preParseMessage(testBytes);
    expect(result).toEqual([
      'ChannelInfoSchema',
      '{"channelName":"channel","channelID":"channelID","user":"","action":"test"}',
    ]);
  });
  it('Server receives ChannelInfoSchema data from client', () => {
    expect(() => {
      parseMessageFromClient(testBytes, chatServer, ws);
    }).not.toThrow();
  });
});

describe('Data parser test for MessageInfo', () => {
  const messageInfo: MessageInfo = {
    to: 'receiver',
    channel: 'channel',
    M_id: 'messageID',
    time: 'Fri, 24 Nov 2023 09:21:06 GMT',
    sender: 'sender',
    msg: 'test',
  };
  const objectString = JSON.stringify(messageInfo);
  const typeNumber = typeList.indexOf('MessageInfo');
  const testcommandbyte = Buffer.from(String.fromCharCode(typeNumber));
  const testBytes = Buffer.concat([testcommandbyte, Buffer.from(objectString)]);
  it('Send MessageInfo data to the server in the correct format', () => {
    const ws = new MockIWebSocket(fakeURL, 'client-2');
    sendData(objectString, 'MessageInfo', ws);
    const expected = testBytes;
    expect(wss.data[wss.data.length - 1]).toEqual(expected);
  });
  it('Processes raw data and separates the type and message', () => {
    const result = preParseMessage(testBytes);
    expect(result).toEqual([
      'MessageInfo',
      '{"to":"receiver","channel":"channel","M_id":"messageID","time":"Fri, 24 Nov 2023 09:21:06 GMT","sender":"sender","msg":"test"}',
    ]);
  });
  it('Server receives MessageInfo data from client', () => {
    expect(() => {
      parseMessageFromClient(testBytes, chatServer, ws);
    }).not.toThrow();
  });
});

describe('Data parser test for LogoutInfo', () => {
  const userInfo: UserInfo = 'user1';
  const objectString = JSON.stringify(userInfo);
  const typeNumber = typeList.indexOf('LogoutInfo');
  const testcommandbyte = Buffer.from(String.fromCharCode(typeNumber));
  const testBytes = Buffer.concat([testcommandbyte, Buffer.from(objectString)]);
  it('Send LogoutInfo data to the server in the correct format', () => {
    const ws = new MockIWebSocket(fakeURL, 'client-2');
    sendData(objectString, 'LogoutInfo', ws);
    const expected = testBytes;
    expect(wss.data[wss.data.length - 1]).toEqual(expected);
  });
  it('Processes raw data and separates the type and message', () => {
    const result = preParseMessage(testBytes);
    expect(result).toEqual(['LogoutInfo', '"user1"']);
  });
  it('Server receives LogoutInfo data from client', () => {
    expect(() => {
      parseMessageFromClient(testBytes, chatServer, ws);
    }).not.toThrow();
  });
});

describe('Data parser test for ChannelResponse', () => {
  it('Client receives ChannelResponse data from server', () => {
    const channelResponse: ChannelResponse = { message: 'test', goal: 'join' };
    const objectString = JSON.stringify(channelResponse);
    const typeNumber = typeList.indexOf('ChannelResponse');
    const testcommandbyte = Buffer.from(String.fromCharCode(typeNumber));
    const testBytes = Buffer.concat([testcommandbyte, Buffer.from(objectString)]);
    expect(() => {
      parseMessageFromServer(testBytes, ws);
    }).not.toThrow();
  });
});

afterAll(() => {
  const db: Query = new Query(
    './database-files/database-clients-channels.json',
    './database-files/database-messages',
    './database-files/database-shared-files',
  );

  db.loadUsersAndChannels();
  db.removeUser('test1234567876543212345678');
  db.saveUsersAndChannels();
});
