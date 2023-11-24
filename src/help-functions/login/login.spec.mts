// @author Lars Jacobs
// @Date  2023-11-22

import { expect, describe, it, beforeEach, vi } from 'vitest';
import { passwordHash } from '../../Password-Hash/password-hash.mjs';
import type { Login } from '../type-parsing/protocol-types.mjs';
import { DummyWebSocket, MockIWebSocket, MockWebSocketServer } from '../../protocol/__mock__/ws-mock.mjs';
import { serverLogin } from './login.mjs';
import { ChatServer } from '../../chat-server/chat-server.mjs';
import { sendData } from '../type-parsing/data-parser.mjs';

// describe('serverLogin', () => {
//   const login: Login = {
//     username: 'lol',
//     password: passwordHash('test'),
//   };
//   const fakeURL = 'ws://fake-url-1';
//   const wss = new MockWebSocketServer(fakeURL);
//   const chatServer = new ChatServer(wss);
//   const ws = new MockIWebSocket(fakeURL, 'client-1');
//   const dws = new DummyWebSocket(fakeURL);

//   it('returns a LoginResponse', () => {
//     serverLogin(login, chatServer, ws);
//     const expectedResponse = {
//       goal: 'login',
//       success: 'true',
//       message: 'Login successful',
//     };
//     const sendDataSpy = vi.fn(sendData);
//     expect(sendDataSpy).toHaveBeenCalled();
//   });
// });
