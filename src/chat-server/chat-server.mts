// author: Dirk Nuyens, Lars Jacobs, Wouter Lambrecht, Hanzhe Wang
// date: 2023-11-13

import type { RawData } from 'ws';
import type { IncomingMessage } from 'node:http';
import type { ChannelId, ChannelName } from '../protocol/proto.mjs';
import type { IWebSocket, IWebSocketServer } from '../protocol/ws-interface.mjs';
import { parseMessageFromClient } from '../help-functions/type-parsing/data-parser.mjs';

import Debug from 'debug';
const debug = Debug('chatter:ChatServer');

export class ChatServer {
  ended: Promise<void>;
  server: IWebSocketServer;
  channels = new Map<ChannelId, ChannelName>();
  users = new Map<string, IWebSocket>(); // email -> ws

  constructor(server: IWebSocketServer) {
    this.server = server;
    this.ended = new Promise<void>((resolve, _reject) => {
      this.server.on('close', () => resolve());
    });
    this.server.on('error', (error: Error) => this.onServerError(error));
    this.server.on('connection', (ws: IWebSocket, request: IncomingMessage | string | undefined) =>
      this.onConnection(ws, request),
    );
    this.server.on('close', () => this.onServerClose());
  }

  onServerError(error: Error) {
    debug('WebSocketServer error: %o', error);
  }

  onServerClose() {
    debug('WebSocketServer closed');
  }

  /**
   * Install listeners when a new client connects.
   * @param ws The WebSocket of the new client.
   * @param request
   */
  onConnection(ws: IWebSocket, request: IncomingMessage | string | undefined) {
    const ip = typeof request === 'string' ? request : request?.socket?.remoteAddress ?? '{unknown IP}';
    debug(`Connection from ${ip}, current number of connected clients is ${this.server.clients.size}`);
    // Now install a listener for messages from this client:
    ws.on('message', (data: RawData, isBinary: boolean) => this.onClientRawMessage(ws, data, isBinary));
    ws.on('close', (code: number, reason: Buffer) => this.onClientClose(code, reason));
  }

  onClientRawMessage(ws: IWebSocket, data: RawData, _isBinary: boolean) {
    debug('Received raw message %o', data);
    // Now do something (parse the message and act accordingly).
    parseMessageFromClient(data, this, ws);
  }

  onClientClose(code: number, reason: Buffer) {
    debug('Client closed connection: %d: %s', code, reason.toString());
  }

  userOnline(email: string, ws: IWebSocket) {
    if (this.users.has(email)) {
      return false;
    } else {
      this.users.set(email, ws);
      return true;
    }
  }

  userOffline(email: string) {
    if (this.users.has(email)) {
      this.users.delete(email);
      return true;
    } else {
      return false;
    }
  }

  getUserById(email: string) {
    return this.users.get(email);
  }

  getUserByWs(ws: IWebSocket) {
    for (const [key, value] of this.users) {
      if (value === ws) {
        return key;
      }
    }
    return undefined;
  }
}
