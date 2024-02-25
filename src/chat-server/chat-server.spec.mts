// @author Lars Jacobs, Wouter Lambrecht, Hanzhe Wang
// @date 2023-11-13

import { expect, describe, it, vi, vitest, afterAll } from 'vitest';

import { MockWebSocketServer, MockIWebSocket, DummyWebSocket } from '../protocol/__mock__/ws-mock.mjs';
import { ChatServer } from './chat-server.mjs';
import type { Test } from '../help-functions/type-parsing/protocol-types.mjs';
import {
  parseMessageFromClient,
  parseMessageFromServer,
  sendData,
} from '../help-functions/type-parsing/data-parser.mjs';
import { createSeparateFiles, createTestDb, deleteTestDb } from '../database/db-helper.mjs';

async function flushPromises() {
  await new Promise<void>((resolve) => setTimeout(resolve));
}

const fakeURL = 'ws://fake-url-1';
const wss = new MockWebSocketServer(fakeURL);
const testDbPath = 'chat-server-test' + createSeparateFiles(__filename);
const db = createTestDb(testDbPath);
const chatServer = new ChatServer(wss, db);
const serverSpy = vi.spyOn(chatServer, 'onClientRawMessage');
const serverStartSpy = vi.spyOn(chatServer, 'onServerStart');
const receivedData = new Array<string>();
// const ws = new WebSocket(fakeURL);
const ws = new DummyWebSocket(fakeURL);
const ws1 = new MockIWebSocket(fakeURL, 'client-1');
const ws2 = new MockIWebSocket(fakeURL, 'client-2');

afterAll(() => {
  deleteTestDb(testDbPath);
});

describe('ChatServer', () => {
  it('succeeds', () => {});
  it('All connected clients receive all messages (in our dummy test setup where we broadcast to all clients)', async () => {
    expect(wss.socketsClientToServer.has(ws1)).toEqual(true);
    expect(wss.socketsClientToServer.has(ws2)).toEqual(true);
    const p1 = new Promise<void>((resolve) => {
      ws1.on('message', (data) => {
        const parsed = parseMessageFromServer(data, ws);
        if (typeof parsed !== 'string') {
          throw new Error('parsed failed');
        }
        receivedData.push(parsed);
        resolve();
      });
    });
    const p2 = new Promise<void>((resolve) => {
      ws2.on('message', (data) => {
        const parsed = parseMessageFromServer(data, ws);
        if (typeof parsed !== 'string') {
          throw new Error('parsed failed');
        }
        receivedData.push(parsed);
        resolve();
      });
    });
    await flushPromises();
    const test: Test = {
      data: 'data',
    };
    sendData(JSON.stringify(test), 'Test', ws1);
    await Promise.all([p1, p2]);
    expect(serverSpy).toHaveBeenCalled();
    const parsed = parseMessageFromClient(wss.data[0] as Buffer, chatServer, ws1);
    expect(parsed).toEqual(test);
    expect(receivedData).toEqual(['data', 'data']);
  });
  it('loads the database', async () => {
    const spy = vitest.spyOn(db, 'loadUsersAndChannels');
    await chatServer.onServerStart();
    expect(spy).toHaveBeenCalled();
  });
  it('saves the database', async () => {
    const spy = vitest.spyOn(db, 'saveUsersAndChannels');
    await chatServer.onServerClose();
    expect(spy).toHaveBeenCalled();
  });
  it('purges the database', async () => {
    const spy = vitest.spyOn(db, 'databasePurge');
    await chatServer.onServerStart();
    expect(spy).toHaveBeenCalled();
  });
  it('purges the database every day', async () => {
    const spy = vitest.spyOn(global, 'setInterval');
    await chatServer.onServerStart();
    expect(spy).toHaveBeenCalled();
  });
  //placeholder test
  it('debugs on client close', () => {
    const spy = vitest.spyOn(chatServer, 'onClientClose');
    chatServer.onClientClose(0, Buffer.from(''));
    expect(spy).toHaveBeenCalled();
  });
  // placeholder test
  it('debugs on server start', async () => {
    const spy = vitest.spyOn(chatServer, 'onServerStart');
    await chatServer.onServerStart();
    expect(spy).toHaveBeenCalled();
  });
  // placeholder test
  it('debugs on server close', async () => {
    const spy = vitest.spyOn(chatServer, 'onServerClose');
    await chatServer.onServerClose();
    expect(spy).toHaveBeenCalled();
  });
  // placeholder test
  it('debugs on server error', () => {
    const spy = vitest.spyOn(chatServer, 'onServerError');
    chatServer.onServerError(new Error());
    expect(spy).toHaveBeenCalled();
  });
  it('userOnline returns true when user is not online', () => {
    const result = chatServer.userOnline('test', ws1);
    expect(result).toEqual(true);
    expect(chatServer.users.has('test')).toEqual(true);
    expect(chatServer.users.get('test')).toEqual(ws1);
    expect(chatServer.users.size).toEqual(1);
  });
  it('userOnline returns false when user is online', () => {
    const result = chatServer.userOnline('test', ws2);
    expect(result).toEqual(false);
    expect(chatServer.users.has('test')).toEqual(true);
    expect(chatServer.users.get('test')).toEqual(ws1);
    expect(chatServer.users.size).toEqual(1);
  });
  it('userOffline returns true when user was online', () => {
    const result = chatServer.userOffline('test');
    expect(result).toEqual(true);
    expect(chatServer.users.has('test')).toEqual(false);
    expect(chatServer.users.size).toEqual(0);
  });
  it('userOffline returns false when user was not online', () => {
    const result = chatServer.userOffline('test');
    expect(result).toEqual(false);
    expect(chatServer.users.has('test')).toEqual(false);
    expect(chatServer.users.size).toEqual(0);
  });
  it('servserstart is called', () => {
    expect(serverStartSpy).toHaveBeenCalled();
  });
});
