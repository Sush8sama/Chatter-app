// @author Wouter Lambrecht, Luna Mei Baeyens
// @date 2023-11-07

import { expect, describe, it, afterAll, vi } from 'vitest';

import { MockWebSocketServer, MockIWebSocket, DummyWebSocket } from '../../protocol/__mock__/ws-mock.mjs';
import {
  typeList,
  type Test,
  ChannelInfoSchema,
  MessageInfo,
  ChannelResponse,
  Login,
  Register,
  LoginResponse,
  LogoutInfo,
  MessageResponse,
  View,
  ViewResponse,
  MessageLookup,
  MessageLookupResponse,
} from './protocol-types.mjs';
import { parseMessageFromClient, parseMessageFromServer, preParseMessage, sendData } from './data-parser.mjs';
import { ChatServer } from '../../chat-server/chat-server.mjs';
import { Query } from '../../database/queries.mjs';
import { bytesToString } from '../file-sharing/file-sharing.mjs';
import { createSeparateFiles, createTestDb, deleteTestDb } from '../../database/db-helper.mjs';

let username: string;
if (__filename.endsWith('.mjs')) {
  username = 'test12345678-mjs';
} else {
  username = 'test12345678-mts';
}

const test: Test = {
  data: 'data',
};

const dbPath = 'data-parser-test' + createSeparateFiles(__filename);
const testDb = createTestDb(dbPath);
const objectString = JSON.stringify(test);
const typeNumber = typeList.indexOf('Test');
const testcommandbyte = Buffer.from(String.fromCharCode(typeNumber));
const testBytes = Buffer.concat([testcommandbyte, Buffer.from(objectString)]);
const fakeURL = 'ws://fake-url-1';
const wss = new MockWebSocketServer(fakeURL);
const chatServer = new ChatServer(wss, testDb);
const ws = new DummyWebSocket(fakeURL);

const consoleSpy = vi.spyOn(console, 'log');

afterAll(() => {
  deleteTestDb(dbPath);
});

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
    expect([result[0], bytesToString(result[1])]).toEqual(['Test', '{"data":"data"}']);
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
      username: username,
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
      username: username,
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
    // const result = parseMessageFromServer(loginResponseBytes, ws);
    // const expected = loginResponse.goal + '$$' + loginResponse.success + '$$' + loginResponse.message;
    // expect(result).toEqual(expected);
    parseMessageFromServer(loginResponseBytes, ws);
    expect(consoleSpy).toHaveBeenCalledWith(
      "Login succeeded. You are now in main. Type 'help' to see all available commands.\n",
    );
  });
  it('channel response from server', () => {
    const channelResponse: ChannelResponse = {
      message: 'test',
      goal: 'channel',
    };
    const channelResponseCommandByte = Buffer.from(String.fromCharCode(typeList.indexOf('ChannelResponse')));
    const channelResponseBytes = Buffer.concat([
      channelResponseCommandByte,
      Buffer.from(JSON.stringify(channelResponse)),
    ]);
    expect(() => {
      parseMessageFromServer(channelResponseBytes, ws);
    }).not.toThrow();
    // const result = parseMessageFromServer(channelResponseBytes, ws);
    // const expected = channelResponse.goal + '$$' + channelResponse.message;
    // expect(result).toEqual(expected);
    parseMessageFromServer(channelResponseBytes, ws);
    expect(consoleSpy).toHaveBeenCalledWith('\rtest\n');
  });
  it('viewchannel response from server', () => {
    const viewchannelResponse: ViewResponse = {
      view: 'channels',
      list: ['test'],
    };
    const viewchannelResponseCommandByte = Buffer.from(String.fromCharCode(typeList.indexOf('ViewResponse')));
    const viewchannelResponseBytes = Buffer.concat([
      viewchannelResponseCommandByte,
      Buffer.from(JSON.stringify(viewchannelResponse)),
    ]);
    expect(() => {
      parseMessageFromServer(viewchannelResponseBytes, ws);
    }).not.toThrow();
    // const result = parseMessageFromServer(viewchannelResponseBytes, ws);
    // const expected = 'ViewResponse$$channels$$test$$';
    // expect(result).toEqual(expected);
    parseMessageFromServer(viewchannelResponseBytes, ws);
    expect(consoleSpy).toHaveBeenCalledWith('\rYou have joined the following channels:');
    expect(consoleSpy).toHaveBeenCalledWith(' - test');
  });
  it('viewuser response from server', () => {
    const viewuserResponse: ViewResponse = {
      view: 'users',
      list: ['test'],
    };
    const viewuserResponseCommandByte = Buffer.from(String.fromCharCode(typeList.indexOf('ViewResponse')));
    const viewuserResponseBytes = Buffer.concat([
      viewuserResponseCommandByte,
      Buffer.from(JSON.stringify(viewuserResponse)),
    ]);
    expect(() => {
      parseMessageFromServer(viewuserResponseBytes, ws);
    }).not.toThrow();
    // const result = parseMessageFromServer(viewuserResponseBytes, ws);
    // const expected = 'ViewResponse$$channels$$test$$';
    // expect(result).toEqual(expected);
    parseMessageFromServer(viewuserResponseBytes, ws);
    expect(consoleSpy).toHaveBeenCalledWith('\rThis channel has the following users:');
  });
  it('messageResponse response from server', () => {
    const messageResponse: MessageResponse = {
      message: 'test',
      action: 'all',
      sender: 'test',
      channel: 'test',
    };
    const messageResponseCommandByte = Buffer.from(String.fromCharCode(typeList.indexOf('MessageResponse')));
    const messageResponseBytes = Buffer.concat([
      messageResponseCommandByte,
      Buffer.from(JSON.stringify(messageResponse)),
    ]);
    expect(() => {
      parseMessageFromServer(messageResponseBytes, ws);
    }).not.toThrow();
    // const result = parseMessageFromServer(messageResponseBytes, ws);
    // const expected = 'MessageResponse$$test$$test$$test$$test';
    // expect(result).toEqual(expected);
    parseMessageFromServer(messageResponseBytes, ws);
    expect(consoleSpy).toHaveBeenCalledWith(
      '\rYou have a new message in channel \x1b[1m%s\x1b[0m.',
      messageResponse.channel,
    );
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
    expect([result[0], bytesToString(result[1])]).toEqual(['Test', '{"data":"data"}']);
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

describe('Data parser test for ChannelInfoSchema', () => {
  for (const action of ['join', 'leave', 'create', 'open', 'close']) {
    const channelInfoSchema: ChannelInfoSchema = {
      channelName: 'channel',
      channelID: 'channelID',
      user: '',
      action: action,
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
      expect([result[0], bytesToString(result[1])]).toEqual([
        'ChannelInfoSchema',
        '{"channelName":"channel","channelID":"channelID","user":"","action":"' + action + '"}',
      ]);
    });
    it('Server receives ChannelInfoSchema data from client', () => {
      expect(() => {
        parseMessageFromClient(testBytes, chatServer, ws);
      }).toThrow('Send method on mockws not implemented.');
    });
  }
});

describe('Data parser test for ViewUsers', () => {
  const viewUser: View = {
    view: 'channels',
    channel: 'channel',
    user: '',
  };
  const objectString = JSON.stringify(viewUser);
  const typeNumber = typeList.indexOf('View');
  const testcommandbyte = Buffer.from(String.fromCharCode(typeNumber));
  const testBytes = Buffer.concat([testcommandbyte, Buffer.from(objectString)]);
  it('Send ViewUsers data to the server in the correct format', () => {
    const ws = new MockIWebSocket(fakeURL, 'client-2');
    sendData(objectString, 'View', ws);
    const expected = testBytes;
    expect(wss.data[wss.data.length - 1]).toEqual(expected);
  });
  it('Processes raw data and separates the type and message', () => {
    const result = preParseMessage(testBytes);
    expect([result[0], bytesToString(result[1])]).toEqual([
      'View',
      '{"view":"channels","channel":"channel","user":""}',
    ]);
  });
  it('Server receives MessageInfo data from client', () => {
    expect(() => {
      parseMessageFromClient(testBytes, chatServer, ws);
    }).toThrow('Send method on mockws not implemented.');
  });
});

describe('Data parser test for ViewChannel', () => {
  const viewChannel: View = {
    view: 'channels',
    channel: 'channel',
    user: '',
  };
  const objectString = JSON.stringify(viewChannel);
  const typeNumber = typeList.indexOf('View');
  const testcommandbyte = Buffer.from(String.fromCharCode(typeNumber));
  const testBytes = Buffer.concat([testcommandbyte, Buffer.from(objectString)]);
  it('Send ViewChannel data to the server in the correct format', () => {
    const ws = new MockIWebSocket(fakeURL, 'client-2');
    sendData(objectString, 'View', ws);
    const expected = testBytes;
    expect(wss.data[wss.data.length - 1]).toEqual(expected);
  });
  it('Processes raw data and separates the type and message', () => {
    const result = preParseMessage(testBytes);
    expect([result[0], bytesToString(result[1])]).toEqual([
      'View',
      '{"view":"channels","channel":"channel","user":""}',
    ]);
  });
  it('Server receives ViewChannel data from client', () => {
    expect(() => {
      parseMessageFromClient(testBytes, chatServer, ws);
    }).toThrow('Send method on mockws not implemented.');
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
    action: 'send',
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
    expect([result[0], bytesToString(result[1])]).toEqual([
      'MessageInfo',
      '{"to":"receiver","channel":"channel","M_id":"messageID","time":"Fri, 24 Nov 2023 09:21:06 GMT","sender":"sender","msg":"test","action":"send"}',
    ]);
  });
  it('Server receives MessageInfo data from client', () => {
    expect(() => {
      parseMessageFromClient(testBytes, chatServer, ws);
    }).not.toThrow();
  });
});

describe('Data parser test for MessageInfo send_private', () => {
  const messageInfo: MessageInfo = {
    to: 'receiver',
    channel: 'channel',
    M_id: 'messageID',
    time: 'Fri, 24 Nov 2023 09:21:06 GMT',
    sender: 'sender',
    msg: 'test',
    action: 'send_private',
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
    expect([result[0], bytesToString(result[1])]).toEqual([
      'MessageInfo',
      '{"to":"receiver","channel":"channel","M_id":"messageID","time":"Fri, 24 Nov 2023 09:21:06 GMT","sender":"sender","msg":"test","action":"send_private"}',
    ]);
  });
  it('Server receives MessageInfo data from client', () => {
    expect(() => {
      parseMessageFromClient(testBytes, chatServer, ws);
    }).not.toThrow();
  });
});

describe('Data parser test for LogoutInfo', () => {
  const logoutInfo: LogoutInfo = '';
  const objectString = JSON.stringify(logoutInfo);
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
    expect([result[0], bytesToString(result[1])]).toEqual(['LogoutInfo', '""']);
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

describe('Data parser test for MessageLookup', () => {
  const MessageLookupobj: MessageLookup = {
    time: 'time',
    channel: 'channel',
  };
  const objectString = JSON.stringify(MessageLookupobj);
  const typeNumber = typeList.indexOf('MessageLookup');
  const testcommandbyte = Buffer.from(String.fromCharCode(typeNumber));
  const testBytes = Buffer.concat([testcommandbyte, Buffer.from(objectString)]);

  it('Send MessageInfo data to the server in the correct format', () => {
    const ws = new MockIWebSocket(fakeURL, 'client-2');
    sendData(objectString, 'MessageLookup', ws);
    const expected = testBytes;
    expect(wss.data[wss.data.length - 1]).toEqual(expected);
  });
  it('Processes raw data and separates the type and message', () => {
    const result = preParseMessage(testBytes);
    expect([result[0], bytesToString(result[1])]).toEqual(['MessageLookup', '{"time":"time","channel":"channel"}']);
  });
  it('Server receives MessageInfo data from client', () => {
    expect(() => {
      parseMessageFromClient(testBytes, chatServer, ws);
    }).not.toThrow();
  });
});

describe('Data parser test for MessageLookup', () => {
  it('Client receives MessageInfoResponse data from server', () => {
    const MessageLookupResponseObj: MessageLookupResponse = ['String1', 'String2'];
    const MessageLookupResponseCommandByte = Buffer.from(
      String.fromCharCode(typeList.indexOf('MessageLookupResponse')),
    );
    const MessageLookupResponseBytes = Buffer.concat([
      MessageLookupResponseCommandByte,
      Buffer.from(JSON.stringify(MessageLookupResponseObj)),
    ]);
    expect(() => {
      parseMessageFromServer(MessageLookupResponseBytes, ws);
    }).not.toThrow();
    // const result = parseMessageFromServer(MessageLookupResponseBytes, ws);
    // const expected = 'MessageLookupResponse$$String1$$String2';
    // expect(result).toEqual(expected);
    parseMessageFromServer(MessageLookupResponseBytes, ws);
    expect(consoleSpy).toHaveBeenCalledWith('String1\n');
  });
});

afterAll(() => {
  const db: Query = new Query(
    './database-files/database-clients-channels.json',
    './database-files/database-messages',
    './database-files/database-shared-files',
  );

  db.loadUsersAndChannels();
  db.removeUser(username);
  db.saveUsersAndChannels();
});
