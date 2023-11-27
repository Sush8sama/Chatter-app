// @author Wouter Lambrecht, Luna Mei Baeyens
// @date 2023-11-07

import { expect, describe, it, afterAll } from 'vitest';

import { MockWebSocketServer, MockIWebSocket, DummyWebSocket } from '../../protocol/__mock__/ws-mock.mjs';
import { typeList, type Test, UserInfo, ChannelInfoSchema, MessageInfo, ChannelResponse } from './protocol-types.mjs';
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
const ws = new MockIWebSocket(fakeURL, 'client-1');
const dws = new DummyWebSocket(fakeURL);

describe('Case tests', () => {
  it('Server receives Test data from client', () => {
    expect(() => {
      parseMessageFromClient(testBytes, chatServer, ws);
    }).not.toThrow();
    expect(() => {
      parseMessageFromServer(testBytes, dws);
    }).not.toThrow();
  });

  it('throws error when no case is found', () => {
    expect(() => {
      const wrongBytes = Buffer.concat([Buffer.from(String.fromCharCode(0)), Buffer.from(objectString)]);
      parseMessageFromClient(wrongBytes, chatServer, ws);
    }).toThrow();
    expect(() => {
      const wrongBytes = Buffer.concat([Buffer.from(String.fromCharCode(0)), Buffer.from(objectString)]);
      parseMessageFromServer(wrongBytes, dws);
    }).toThrow();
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
    expect(wss.data[1]).toEqual(expected);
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
    expect(wss.data[2]).toEqual(expected);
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
    expect(wss.data[3]).toEqual(expected);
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
    expect(wss.data[4]).toEqual(expected);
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
      parseMessageFromServer(testBytes, dws);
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
