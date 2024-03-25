// author: Wouter Lambrecht
// date: 2023-11-20

import { expect, describe, it, vi, afterAll, beforeAll } from 'vitest';

import { MockWebSocketServer, MockIWebSocket, DummyWebSocket } from '../../protocol/__mock__/ws-mock.mjs';
import { ChatServer } from '../../chat-server/chat-server.mjs';
import {
  bytesToString,
  createByteFormat,
  decodeAs2Bytes,
  encodeAs2Bytes,
  handleFileDownload,
  handleFileRequest,
  handleFileUpload,
  parseByteFormat,
  requestFile,
  sendFile,
  stringToBytes,
} from './file-sharing.mjs';
import { existsSync, readFileSync, rmSync } from 'fs';
import {
  createSeparateFiles,
  createTestDb,
  deleteTestDb,
  getProjectDirectory,
  mkdirAdv,
} from '../../database/db-helper.mjs';
import type { User, Channel } from '../../database/interfaces.mjs';
import { typeList, type RequestFile } from '../type-parsing/protocol-types.mjs';
import path from 'path';
import { encode } from '../compression/lempel-ziv-welch.mjs';

const fakeURL = 'ws://fake-url-1';
const wss = new MockWebSocketServer(fakeURL);
const identifier = createSeparateFiles(__filename);
const testDb = createTestDb('file-sharing-test' + identifier);
const chatServer = new ChatServer(wss, testDb);
const ws = new MockIWebSocket(fakeURL, 'client-1');
const dws = new DummyWebSocket(fakeURL);

// user
const userId = 'user@example.com';
const user: User = {
  user: userId,
  username: 'test',
  hashed_pass: 'test',
  salt: 'test',
  channels: [],
  friends: [],
  friend_requests: [],
  invites: [],
  last_seen: 'test',
};

// channel
const channelId = '123';
const channel: Channel = {
  id: channelId,
  name: 'test',
  users: [userId],
  messages: [],
  files: [],
};

// file
const fileName = 'huffman-test.txt';
const fileName2 = 'huffman-test (1).txt';
const testFile = './src/help-functions/compression/huffman-test.txt';
const lzw = encode(readFileSync(testFile));
let uploadedFileId: string;

const projectLocation = getProjectDirectory();
const testDir = 'tmp-downloads' + identifier;
const absTestDir = path.join(projectLocation, testDir);
mkdirAdv(absTestDir);

beforeAll(async () => {
  testDb.addUser(user);
  chatServer.userOnline(userId, ws);
  testDb.addChannel(channel);
  testDb.joinChannel(userId, channelId);
  await testDb.saveUsersAndChannels();
});

describe('File sharing', () => {
  it('Converts a byte list to a string and back', () => {
    const testString = 'test';
    const testBytes = stringToBytes(testString);
    const result = bytesToString(testBytes);
    expect(result).toEqual(testString);
  });

  it('Converts a number to a byte list and back', () => {
    const largeNumber = 12345;
    const testBytes = encodeAs2Bytes(largeNumber);
    const result = decodeAs2Bytes(testBytes);
    expect(result).toEqual(largeNumber);
  });

  it('Creates a byte list containing the file metadata, the file decode information and the file encoded data and parses it back', () => {
    const bytes = createByteFormat(channelId, fileName, lzw);
    const [fileSharing, encoded_lzw] = parseByteFormat(bytes);
    expect(fileSharing.to).toEqual(channelId);
    expect(fileSharing.fileName).toEqual(fileName);
    expect(Buffer.compare(encoded_lzw, lzw)).toEqual(0);
  });

  it('Throws an error when the byte list is not in the correct format', () => {
    let bytes = Buffer.from([]);
    expect(() => {
      parseByteFormat(bytes);
    }).toThrowError(new Error('wrong format'));

    bytes = Buffer.concat([encodeAs2Bytes(16), Buffer.from('{"test": "test"}')]);
    expect(() => {
      parseByteFormat(bytes);
    }).toThrowError(new Error('parsing json failed'));
  });

  it('Client sends a non existing file to the server', () => {
    const spy = vi.spyOn(console, 'log');
    sendFile(channelId, 'non-existing-file.txt', dws);
    expect(spy).toHaveBeenCalledWith(`\rThe file you provided didn't meet the correct criteria.\n`);
  });

  it('Client tries to sends a directory to the server', () => {
    const spy = vi.spyOn(console, 'log');
    sendFile(channelId, testDir, dws);
    expect(spy).toHaveBeenCalledWith(`\rThe file you provided didn't meet the correct criteria.\n`);
  });

  it('Client sends an existing txt file', () => {
    const spy = vi.spyOn(dws, 'send');
    try {
      sendFile(channelId, testFile, dws);
    } catch (e) {
      null;
    }
    expect(spy).toThrowError(new Error('Send method on mockws not implemented.'));
  });

  it('Server handles a file upload', async () => {
    const spy = vi.spyOn(console, 'log');

    const unauthorisedUser = new MockIWebSocket(fakeURL, 'unauthorised-user');
    await handleFileUpload(Uint8Array.from([]), chatServer, unauthorisedUser);
    expect(spy).toHaveBeenCalledWith('Could not find user');

    const nonExistingChannelId = 'non-existing-channel-id';
    const wrongData = createByteFormat(nonExistingChannelId, fileName, lzw);
    await handleFileUpload(wrongData, chatServer, ws);
    expect(spy).toHaveBeenCalledWith('Could not save file');

    const correctData = createByteFormat(channelId, fileName, lzw);
    await handleFileUpload(correctData, chatServer, ws, false);
    const channel = testDb.getChannel(channelId);
    expect(channel).toBeDefined();
    if (channel === undefined) {
      return;
    }
    const channelFiles = channel.files;
    expect(channelFiles.length).toEqual(1);
    if (channelFiles.length !== 1) {
      return;
    }
    const fileId = channelFiles[0];
    expect(fileId).toBeDefined();
    if (fileId === undefined) {
      return;
    }
    uploadedFileId = fileId;
    expect(spy).toHaveBeenCalledWith('file saved with id: ' + fileId);
  });

  it('Client requests a file', () => {
    const spy = vi.spyOn(dws, 'send');
    try {
      requestFile('non-existing-file-id', dws);
    } catch (e) {
      null;
    }
    expect(spy).toThrowError(new Error('Send method on mockws not implemented.'));
  });

  it('Server sends a file', async () => {
    const clientWS = chatServer.getUserById(userId);
    expect(clientWS).toBeDefined();
    if (clientWS === undefined) {
      return;
    }
    const spy = vi.spyOn(clientWS, 'send');

    expect(uploadedFileId).toBeDefined();
    if (uploadedFileId === undefined) {
      return;
    }

    const req: RequestFile = {
      fileID: uploadedFileId,
    };
    await handleFileRequest(req, chatServer, clientWS);

    const data = await testDb.getFile(uploadedFileId);
    expect(data).toBeDefined();
    if (data === undefined) {
      return;
    }
    const typeNumber = typeList.indexOf('FileSharing');
    const res = Buffer.concat([Buffer.from([typeNumber]), data]);
    expect(spy).toHaveBeenCalledWith(res);
  });

  it('Client decodes and saves a file', async () => {
    const data = await testDb.getFile(uploadedFileId);
    expect(data).toBeDefined();
    if (data === undefined) {
      return;
    }

    handleFileDownload(data, testDir);
    const filePath = path.join(absTestDir, fileName);
    const downloadedFile = readFileSync(filePath);
    const ogFile = readFileSync(testFile);
    expect(downloadedFile && ogFile).toBeDefined();
    if (downloadedFile === undefined || ogFile === undefined) {
      return;
    }
    expect(downloadedFile).toEqual(ogFile);

    handleFileDownload(data, testDir);
    const filePath2 = path.join(absTestDir, fileName2);
    expect(existsSync(filePath2)).toEqual(true);
  });
});

afterAll(() => {
  deleteTestDb('file-sharing-test' + identifier);
  rmSync(absTestDir, { recursive: true });
});
