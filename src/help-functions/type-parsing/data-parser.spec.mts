// author: Wouter Lambrecht
// date: 2023-11-07

import { expect, describe, it } from 'vitest';

import { MockWebSocketServer, MockIWebSocket, DummyWebSocket } from '../../protocol/__mock__/ws-mock.mjs';
import { typeList, type Test } from './protocol-types.mjs';
import { parseMessageFromClient, parseMessageFromServer, preParseMessage, sendData } from './data-parser.mjs';
import { ChatServer } from '../../chat-server/chat-server.mjs';

describe('Data parser', () => {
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

  it('Server receives Test data from client', () => {
    const ws = new MockIWebSocket(fakeURL, 'client-1');
    expect(() => {
      parseMessageFromClient(testBytes, chatServer, ws);
    }).not.toThrow();
  });

  it('Client receives Test data from server', () => {
    // const ws = new WebSocket(fakeURL);
    const ws = new DummyWebSocket(fakeURL);
    expect(() => {
      parseMessageFromServer(testBytes, ws);
    }).not.toThrow();
  });
});
