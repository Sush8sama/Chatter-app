// author: Wouter Lambrecht
// date: 2023-11-20

import { expect, describe, it, vi } from 'vitest';

import { MockWebSocketServer, MockIWebSocket, DummyWebSocket } from '../../protocol/__mock__/ws-mock.mjs';
import type { FileSharing, RequestFile } from '../type-parsing/protocol-types.mjs';
import { ChatServer } from '../../chat-server/chat-server.mjs';
import { bytesToString, sendFile } from './file-sharing.mjs';
import { sendData } from '../type-parsing/data-parser.mjs';
import { encode_huffman } from '../huffman-coding/huffman-code.mjs';
import { createReadStream } from 'fs';

const fakeURL = 'ws://fake-url-1';
const wss = new MockWebSocketServer(fakeURL);
const chatServer = new ChatServer(wss);
const ws = new MockIWebSocket(fakeURL, 'client-1');
const dws = new DummyWebSocket(fakeURL);

describe('File sharing', () => {
    const userId = 'user@example.com';
    const channelId = '123';
    const testFile = './src/help-functions/huffman-coding/huffman-test.txt';

    it('Client sends a non existing file to the server', async () => {
        const spy = vi.spyOn(console, 'log');
        await sendFile(channelId, 'non-existing-file.txt', dws);
        expect(spy).toHaveBeenCalledWith('Could not open file');
    });

    it('Client sends an existing txt file', async () => {
        const spy = vi.spyOn(dws, 'send');
        try {
            await sendFile(channelId, testFile, dws)
        } catch (e) {
            console.log(e);
        }
        expect(spy).toThrowError(new Error('Send method on mockws not implemented.'));
    });

    it('Server handles a file upload', async () => {
        const huffman = await encode_huffman(createReadStream(testFile));
        const fileSharing: FileSharing = {
            to: channelId,
            from: userId,
            fileName: 'huffman-test.txt',
            fileData: bytesToString(huffman.data),
            decodeData: bytesToString(huffman.decode_information),
        }            
    })
});
