// author: Wouter Lambrecht
// date: 2023-11-07

import { expect, describe, it } from 'vitest';

import { MockWebSocketServer, MockIWebSocket, DummyWebSocket } from '../../protocol/__mock__/ws-mock.mjs';
import { typeList, type Test } from './protocol-types.mjs';
import { parseMessageFromClient, parseMessageFromServer, preParseMessage, sendData } from './data-parser.mjs';
import { ChatServer } from '../../chat-server/chat-server.mjs';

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
    const ws = new MockIWebSocket(fakeURL, 'client-1');
    const wrongBytes = Buffer.concat([Buffer.from(String.fromCharCode(255)), Buffer.from(objectString)]);
    expect(() => {
      preParseMessage(wrongBytes);
    }).toThrow();
  });

  it('Preparse throws error when first byte is undefined', () => {
    const ws = new MockIWebSocket(fakeURL, 'client-1');
    const wrongBytes = Buffer.from([]);
    expect(() => {
      preParseMessage(wrongBytes);
    }).toThrow();
  });
});
