// author: Dirk Nuyens, Wouter Lambrecht
// date: 2022-11-14

import {
  WebSocket,
  type RawData,
  type CloseEvent,
  type ErrorEvent,
  type Event,
  type EventListenerOptions,
  type MessageEvent,
} from 'ws'; // for the WebSocket.readyState values
import type { IWebSocket, IWebSocketEvents, IWebSocketServer, IWebSocketServerEvents } from '../ws-interface.mjs';

import Debug from 'debug';
import type { IncomingMessage, ClientRequest } from 'http';
const debug = Debug('ws-mock');

function isMessageCb(cb: unknown): cb is (data: RawData, isBinary: boolean) => void {
  // FIXME: should not be needed
  return true;
}

function isCloseCb(cb: unknown): cb is (code: number, reason: Buffer) => void {
  // FIXME: should not be needed
  return true;
}

function isOpenCb(cb: unknown): cb is () => void {
  // FIXME: should not be needed
  return true;
}

type ReadyState =
  | typeof WebSocket.CONNECTING
  | typeof WebSocket.OPEN
  | typeof WebSocket.CLOSING
  | typeof WebSocket.CLOSED;

/**
 * This is a dummy implementation of the WebSocket interface.
 * Only use this as a placeholder for the real WebSocket.
 */
export class DummyWebSocket implements WebSocket {
  binaryType: 'nodebuffer' | 'arraybuffer' | 'fragments';
  bufferedAmount: number;
  extensions: string;
  isPaused: boolean;
  protocol: string;
  readyState: 0 | 1 | 2 | 3;
  url: string;
  CONNECTING: 0;
  OPEN: 1;
  CLOSING: 2;
  CLOSED: 3;

  onopen: ((event: Event) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  onclose: ((event: CloseEvent) => void) | null;
  onmessage: ((event: MessageEvent) => void) | null;

  constructor(fakeURL: string) {
    this.binaryType = 'nodebuffer';
    this.bufferedAmount = 0;
    this.extensions = '';
    this.isPaused = false;
    this.protocol = '';
    this.readyState = 0;
    this.url = fakeURL;
    this.CONNECTING = 0;
    this.OPEN = 1;
    this.CLOSING = 2;
    this.CLOSED = 3;
    this.onopen = null;
    this.onerror = null;
    this.onclose = null;
    this.onmessage = null;
  }

  close(_code?: number | undefined, _data?: string | Buffer | undefined): void {
    throw new Error('Method not implemented.');
  }
  ping(_data?: unknown, _mask?: boolean | undefined, _cb?: ((err: Error) => void) | undefined): void {
    throw new Error('Method not implemented.');
  }
  pong(_data?: unknown, _mask?: boolean | undefined, _cb?: ((err: Error) => void) | undefined): void {
    throw new Error('Method not implemented.');
  }
  send(
    data:
      | string
      | number
      | readonly unknown[]
      | Buffer
      | ArrayBuffer
      | Uint8Array
      | SharedArrayBuffer
      | readonly number[]
      | DataView
      | ArrayBufferView
      | { valueOf(): ArrayBuffer }
      | { valueOf(): SharedArrayBuffer }
      | { valueOf(): Uint8Array }
      | { valueOf(): readonly number[] }
      | { valueOf(): string }
      | { [Symbol.toPrimitive](hint: string): string },
    cb?: ((err?: Error | undefined) => void) | undefined,
  ): void;
  send(
    data:
      | string
      | number
      | readonly unknown[]
      | Buffer
      | ArrayBuffer
      | Uint8Array
      | SharedArrayBuffer
      | readonly number[]
      | DataView
      | ArrayBufferView
      | { valueOf(): ArrayBuffer }
      | { valueOf(): SharedArrayBuffer }
      | { valueOf(): Uint8Array }
      | { valueOf(): readonly number[] }
      | { valueOf(): string }
      | { [Symbol.toPrimitive](hint: string): string },
    options: {
      mask?: boolean | undefined;
      binary?: boolean | undefined;
      compress?: boolean | undefined;
      fin?: boolean | undefined;
    },
    cb?: ((err?: Error | undefined) => void) | undefined,
  ): void;
  send(_data: unknown, _options?: unknown, _cb?: unknown): void {
    // const buff = _data as Buffer;
    // console.log(buff.toString());
    throw new Error('Send method on mockws not implemented.');
  }
  terminate(): void {
    throw new Error('Method not implemented.');
  }
  pause(): void {
    throw new Error('Method not implemented.');
  }
  resume(): void {
    throw new Error('Method not implemented.');
  }
  addEventListener(
    method: 'message',
    cb: (event: MessageEvent) => void,
    options?: EventListenerOptions | undefined,
  ): void;
  addEventListener(method: 'close', cb: (event: CloseEvent) => void, options?: EventListenerOptions | undefined): void;
  addEventListener(method: 'error', cb: (event: ErrorEvent) => void, options?: EventListenerOptions | undefined): void;
  addEventListener(method: 'open', cb: (event: Event) => void, options?: EventListenerOptions | undefined): void;
  addEventListener(_method: unknown, _cb: unknown, _options?: unknown): void {
    throw new Error('Method not implemented.');
  }
  removeEventListener(method: 'message', cb: (event: MessageEvent) => void): void;
  removeEventListener(method: 'close', cb: (event: CloseEvent) => void): void;
  removeEventListener(method: 'error', cb: (event: ErrorEvent) => void): void;
  removeEventListener(method: 'open', cb: (event: Event) => void): void;
  removeEventListener(_method: unknown, _cb: unknown): void {
    throw new Error('Method not implemented.');
  }
  on(event: 'close', listener: (this: WebSocket, code: number, reason: Buffer) => void): this;
  on(event: 'error', listener: (this: WebSocket, err: Error) => void): this;
  on(event: 'upgrade', listener: (this: WebSocket, request: IncomingMessage) => void): this;
  on(event: 'message', listener: (this: WebSocket, data: RawData, isBinary: boolean) => void): this;
  on(event: 'open', listener: (this: WebSocket) => void): this;
  on(event: 'ping' | 'pong', listener: (this: WebSocket, data: Buffer) => void): this;
  on(
    event: 'unexpected-response',
    listener: (this: WebSocket, request: ClientRequest, response: IncomingMessage) => void,
  ): this;
  on(event: string | symbol, listener: (this: WebSocket, ...args: unknown[]) => void): this;
  on(_event: unknown, _listener: unknown): this {
    throw new Error('Method not implemented.');
  }
  once(event: 'close', listener: (this: WebSocket, code: number, reason: Buffer) => void): this;
  once(event: 'error', listener: (this: WebSocket, err: Error) => void): this;
  once(event: 'upgrade', listener: (this: WebSocket, request: IncomingMessage) => void): this;
  once(event: 'message', listener: (this: WebSocket, data: RawData, isBinary: boolean) => void): this;
  once(event: 'open', listener: (this: WebSocket) => void): this;
  once(event: 'ping' | 'pong', listener: (this: WebSocket, data: Buffer) => void): this;
  once(
    event: 'unexpected-response',
    listener: (this: WebSocket, request: ClientRequest, response: IncomingMessage) => void,
  ): this;
  once(event: string | symbol, listener: (this: WebSocket, ...args: unknown[]) => void): this;
  once(_event: unknown, _listener: unknown): this {
    throw new Error('Method not implemented.');
  }
  off(event: 'close', listener: (this: WebSocket, code: number, reason: Buffer) => void): this;
  off(event: 'error', listener: (this: WebSocket, err: Error) => void): this;
  off(event: 'upgrade', listener: (this: WebSocket, request: IncomingMessage) => void): this;
  off(event: 'message', listener: (this: WebSocket, data: RawData, isBinary: boolean) => void): this;
  off(event: 'open', listener: (this: WebSocket) => void): this;
  off(event: 'ping' | 'pong', listener: (this: WebSocket, data: Buffer) => void): this;
  off(
    event: 'unexpected-response',
    listener: (this: WebSocket, request: ClientRequest, response: IncomingMessage) => void,
  ): this;
  off(event: string | symbol, listener: (this: WebSocket, ...args: unknown[]) => void): this;
  off(_event: unknown, _listener: unknown): this {
    throw new Error('Method not implemented.');
  }
  addListener(event: 'close', listener: (code: number, reason: Buffer) => void): this;
  addListener(event: 'error', listener: (err: Error) => void): this;
  addListener(event: 'upgrade', listener: (request: IncomingMessage) => void): this;
  addListener(event: 'message', listener: (data: RawData, isBinary: boolean) => void): this;
  addListener(event: 'open', listener: () => void): this;
  addListener(event: 'ping' | 'pong', listener: (data: Buffer) => void): this;
  addListener(
    event: 'unexpected-response',
    listener: (request: ClientRequest, response: IncomingMessage) => void,
  ): this;
  addListener(event: string | symbol, listener: (...args: unknown[]) => void): this;
  addListener(_event: unknown, _listener: unknown): this {
    throw new Error('Method not implemented.');
  }
  removeListener(event: 'close', listener: (code: number, reason: Buffer) => void): this;
  removeListener(event: 'error', listener: (err: Error) => void): this;
  removeListener(event: 'upgrade', listener: (request: IncomingMessage) => void): this;
  removeListener(event: 'message', listener: (data: RawData, isBinary: boolean) => void): this;
  removeListener(event: 'open', listener: () => void): this;
  removeListener(event: 'ping' | 'pong', listener: (data: Buffer) => void): this;
  removeListener(
    event: 'unexpected-response',
    listener: (request: ClientRequest, response: IncomingMessage) => void,
  ): this;
  removeListener(event: string | symbol, listener: (...args: unknown[]) => void): this;
  removeListener(_event: unknown, _listener: unknown): this {
    throw new Error('Method not implemented.');
  }
  // [EventEmitter.captureRejectionSymbol]?(error: Error, event: string, ...args: unknown[]): void {
  //   throw new Error('Method not implemented.');
  // }
  removeAllListeners(_event?: string | symbol | undefined): this {
    throw new Error('Method not implemented.');
  }
  setMaxListeners(_n: number): this {
    throw new Error('Method not implemented.');
  }
  getMaxListeners(): number {
    throw new Error('Method not implemented.');
  }

  // eslint-disable-next-line @typescript-eslint/ban-types
  listeners(_eventName: string | symbol): Function[] {
    throw new Error('Method not implemented.');
  }
  // eslint-disable-next-line @typescript-eslint/ban-types
  rawListeners(_eventName: string | symbol): Function[] {
    throw new Error('Method not implemented.');
  }
  emit(_eventName: string | symbol, ..._args: unknown[]): boolean {
    throw new Error('Method not implemented.');
  }
  // eslint-disable-next-line @typescript-eslint/ban-types
  listenerCount(_eventName: string | symbol, _listener?: Function | undefined): number {
    throw new Error('Method not implemented.');
  }
  prependListener(_eventName: string | symbol, _listener: (...args: unknown[]) => void): this {
    throw new Error('Method not implemented.');
  }
  prependOnceListener(_eventName: string | symbol, _listener: (...args: unknown[]) => void): this {
    throw new Error('Method not implemented.');
  }
  eventNames(): (string | symbol)[] {
    throw new Error('Method not implemented.');
  }
}

export class MockIWebSocket implements IWebSocket {
  readonly fakeURL: string; /// The name of the MockWebSocketServer this socket belongs to (being either server or client side)
  readonly name: string; /// A name given by the user to this MockWebSocket to make it easier to read debug output
  readonly end: 'server' | 'client'; /// Which end of the connection is this socket on
  readonly id: string; /// This id is printed in the debug information, being a combination of fakeURL, name and end

  readyState: ReadyState;

  onMessageCbs = new Array<(data: RawData, isBinary: boolean) => void>();
  onOpenCbs = new Array<() => void>();
  onCloseCbs = new Array<(code: number, reason: Buffer) => void>(); //  Not implemented

  /**
   *
   * @param fakeURL This MockWebSocket will try to connect to a MockWebSocketServer which used this fakeURL to register.
   * @param id A string id to be able to distinguis multiple MockWebSockets. (Normal WebSockets don't have this...)
   *
   * Note we have a socket on the client side and on the server side.
   */
  constructor(fakeURL: string, id = '', end: 'client' | 'server' = 'client') {
    debug(`new MockIWebSocket(${fakeURL}, ${id}, ${end})`);
    this.fakeURL = fakeURL;
    this.name = id;
    this.end = end;
    this.id = `${fakeURL}:${id}:${end}`;
    this.readyState = WebSocket.CONNECTING;
    MockWebSocketServer.servers.get(this.fakeURL)?.connectClient(this);
  }

  //on(event: 'message', cb: (data: RawData, isBinary: boolean) => void): void;
  //on(event: 'close', cb: (code: numpber, reason: Buffer) => void): void;
  on<K extends keyof IWebSocketEvents>(event: K, cb: IWebSocketEvents[K]) {
    if (event === 'message' && isMessageCb(cb)) {
      // FIXME: should be able to do withouth the isMessageCb
      this.onMessageCbs.push(cb);
    } else if (event === 'close' && isCloseCb(cb)) {
      // FIXME: idem
      this.onCloseCbs.push(cb);
    } else if (event === 'open' && isOpenCb(cb)) {
      // FIXME: idem
      this.onOpenCbs.push(cb);
    }
    return this;
  }

  send(data: string | Buffer) {
    debug(`${this.id}: send: %o`, data);
    MockWebSocketServer.servers.get(this.fakeURL)?.sendToOtherEnd(this, data);
  }

  receive(data: string | Buffer): void {
    debug(`${this.id}: receive: %o`, data);
    const isBinary = typeof data === 'string';
    const ddata = typeof data !== 'string' ? data : Buffer.from(data); // Need to repeat the conditional to satisfy typescript
    for (const cb of this.onMessageCbs) {
      debug('- scheduling callback onMessage');
      setImmediate(() => cb(ddata, isBinary));
    }
  }
}

function isServerConnectionCb(cb: unknown): cb is IWebSocketServerEvents['connection'] {
  // FIXME: should not be needed
  return true;
}

function isServerCloseCb(cb: unknown): cb is IWebSocketServerEvents['close'] {
  // FIXME: should not be needed
  return true;
}

function isServerErrorCb(cb: unknown): cb is IWebSocketServerEvents['error'] {
  // FIXME: should not be needed
  return true;
}

export class MockWebSocketServer implements IWebSocketServer {
  static servers = new Map<string, MockWebSocketServer>();

  fakeURL: string;
  data = new Array<string | Buffer>(); /// An array keeping track of all the messages being passed through this server for debugging
  socketsClientToServer = new Map<MockIWebSocket, MockIWebSocket>(); /// Map from server to client side (we have a client side and a server side...)
  socketsServerToClient = new Map<MockIWebSocket, MockIWebSocket>(); /// Map from server to client side

  readonly clients = new Set<MockIWebSocket>(); // These are the client sides

  onConnectionCbs = new Array<IWebSocketServerEvents['connection']>();
  onCloseCbs = new Array<IWebSocketServerEvents['close']>();
  onErrorCbs = new Array<IWebSocketServerEvents['error']>();

  constructor(fakeURL: string) {
    this.fakeURL = fakeURL;
    if (MockWebSocketServer.servers.has(fakeURL)) {
      throw new Error(`You tried to create two MockWebSocketServers with the same fakeURL: ${fakeURL}`);
    }
    MockWebSocketServer.servers.set(fakeURL, this);
  }

  // on(event: 'connection', cb: (socket: IWebSocket, request: IncomingMessage) => void): this;
  // on(event: 'error', cb: (error: Error) => void): this;
  // on(event: 'close' | 'listening', cb: () => void): this;
  on<K extends keyof IWebSocketServerEvents>(event: K, cb: IWebSocketServerEvents[K]) {
    if (event === 'connection' && isServerConnectionCb(cb)) {
      // FIXME: should be able to do withouth the isServerConnectionCb
      this.onConnectionCbs.push(cb);
    } else if (event === 'close' && isServerCloseCb(cb)) {
      // FIXME: idem
      this.onCloseCbs.push(cb);
    } else if (event === 'error' && isServerErrorCb(cb)) {
      // FIXME: idem
      this.onErrorCbs.push(cb);
    }
    return this;
  }

  connectClient(client: MockIWebSocket) {
    if (client.end === 'server') return;
    const serverSide = new MockIWebSocket(this.fakeURL, client.name, 'server');
    this.clients.add(serverSide);
    this.socketsClientToServer.set(client, serverSide);
    this.socketsServerToClient.set(serverSide, client);
    client.readyState = WebSocket.OPEN;
    serverSide.readyState = WebSocket.OPEN;
    setImmediate(() => {
      for (const cb of this.onConnectionCbs) cb(serverSide, `${client.id}`);
      // Note the second argument is normally a http IncommingMessage request, but for our mock class we added `| string`
      // such that our debug socket id can be printed as the `remoteAddress`
      for (const cb of client.onOpenCbs) cb();
    });
  }

  sendToOtherEnd(socket: MockIWebSocket, data: Buffer | string) {
    const otherEnd =
      socket.end === 'server' ? this.socketsServerToClient.get(socket) : this.socketsClientToServer.get(socket);
    debug(`${socket.id}`, '->', `${otherEnd?.id ?? ''}`);
    if (!otherEnd) throw new Error('Lost the other end of the socket connection...');
    if (socket.end === 'client') this.data.push(data); // add to the data received
    otherEnd.receive(data);
  }
}
