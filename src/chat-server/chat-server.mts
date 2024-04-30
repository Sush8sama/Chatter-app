// author: Dirk Nuyens, Lars Jacobs, Wouter Lambrecht, Hanzhe Wang
// date: 2023-11-13

import type { RawData } from 'ws';
import type { IncomingMessage } from 'node:http';
import type { ChannelId, ChannelName } from '../protocol/proto.mjs';
import type { IWebSocket, IWebSocketServer } from '../protocol/ws-interface.mjs';
import { parseMessageFromClient } from '../help-functions/type-parsing/data-parser.mjs';

import Debug from 'debug';
import type { Query } from '../database/queries.mjs';
import { getProductionDb } from '../database/db-helper.mjs';
import { clientLogout } from '../chat-message/logout.mjs';
import type { Register } from '../help-functions/type-parsing/protocol-types.mjs';
const debug = Debug('chatter:ChatServer');

export class ChatServer {
  ended: Promise<void>;
  server: IWebSocketServer;
  channels = new Map<ChannelId, ChannelName>();
  users = new Map<string, IWebSocket>(); // email -> ws
  otk = new Map<string, number>(); // email -> otk
  tempRegUsers = new Map<string, Register>(); // email -> Register
  db: Query;
  isProduction: boolean;
  eMailVerification: boolean;

  /**
   * Create a new chat server.
   * Optionally provide a custom database. Defauft is the production database.
   * @param server
   * @param db
   */
  constructor(
    server: IWebSocketServer,
    db: Query = getProductionDb(),
    isProduction: boolean = false,
    eMailVerification: boolean = true,
  ) {
    this.server = server;
    this.db = db;
    this.isProduction = isProduction;
    this.eMailVerification = eMailVerification;
    this.ended = new Promise<void>((resolve, _reject) => {
      this.server.on('close', () => resolve());
    });
    this.server.on('error', (error: Error) => this.onServerError(error));
    this.server.on('connection', (ws: IWebSocket, request: IncomingMessage | string | undefined) =>
      this.onConnection(ws, request),
    );
    this.onServerStart();
    this.server.on('close', () => {
      this.onServerClose().catch((error) => console.log(error));
    });
  }

  onServerError(error: Error) {
    debug('WebSocketServer error: %o', error);
  }

  onServerStart() {
    debug('WebSocketServer started');

    // load the database

    this.db.loadUsersAndChannels();

    // purge the database every day
    const getOnlineUsers = () => Array.from(this.users.keys());
    this.db.databasePurge(getOnlineUsers());
    const day = 1000 * 60 * 60 * 24;
    if (this.isProduction) this.db.purgeNotification(getOnlineUsers(), day);
    setInterval(() => {
      this.db.databasePurge(getOnlineUsers());
      if (this.isProduction) this.db.purgeNotification(getOnlineUsers(), day);
    }, day);
  }

  async onServerClose() {
    debug('WebSocketServer closed');
    for (const user of this.users) {
      await clientLogout(user[0], this.db);
      this.userOffline(user[0]);
    }
    await this.db.saveUsersAndChannels();
    await this.db.storeAllMessages();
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
    ws.on('message', (data: RawData, isBinary: boolean) => {
      this.onClientRawMessage(ws, data, isBinary).catch((error) => console.log(error));
    });
    ws.on('close', (code: number, reason: Buffer) => this.onClientClose(code, reason));
  }

  async onClientRawMessage(ws: IWebSocket, data: RawData, _isBinary: boolean) {
    debug('Received raw message %o', data);
    // Now do something (parse the message and act accordingly).
    const isAuthenticated = Array.from(this.users.values()).includes(ws);
    await parseMessageFromClient(data, this, ws, isAuthenticated || !this.isProduction);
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

  getOtk(email: string) {
    return this.otk.get(email);
  }

  setOtk(email: string, otk: number) {
    if (this.eMailVerification) {
      this.otk.set(email, otk);
      const fiveMinutes = 1000 * 60 * 5;
      setTimeout(() => {
        this.tempRegUsers.delete(email);
      }, fiveMinutes);
    } else {
      this.otk.set(email, 111111);
    }
  }

  getTmpReg(email: string) {
    return this.tempRegUsers.get(email);
  }

  addTmpReg(register: Register) {
    this.tempRegUsers.set(register.username, register);
    const day = 1000 * 60 * 60 * 24;
    setTimeout(() => {
      this.tempRegUsers.delete(register.username);
    }, day);
  }

  removeTmpReg(email: string) {
    this.tempRegUsers.delete(email);
  }
}
