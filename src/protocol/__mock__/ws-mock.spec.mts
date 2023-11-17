// author: Dirk Nuyens
// date: 2022-10-24

import { expect, describe, it } from 'vitest';

import { DummyWebSocket, MockIWebSocket, MockWebSocketServer } from './ws-mock.mjs';

// async function flushPromises() {
//   await new Promise((resolve) => setTimeout(resolve));
// }

describe('MockWebSocket', () => {
  it('has state CONNECTING when there is no MockWebSocketServer', () => {
    const ws = new MockIWebSocket('fakeURL', 'socket-1');
    expect(ws.readyState).toEqual(0);
  });

  it('fires event listeners on receive', async () => {
    const ws = new MockIWebSocket('fakeURL', 'socket-1');
    // first put the event handler
    let d = '';
    const p = new Promise<void>((resolve) => {
      // Note: do not put expect inside a promise...
      ws.on('message', (data) => {
        d = Array.isArray(data) ? Buffer.concat(data).toString() : Buffer.from(data).toString();
        resolve();
      });
      ws.receive('hello');
    });
    await p;
    expect(d).toEqual('hello');
  });

  it('fires event listeners on receive with multiple listeners', async () => {
    const ws = new MockIWebSocket('fakeURL', 'socket-1');
    let d2 = '';
    const p2 = new Promise<void>((done2) => {
      // Note: do not put expect inside a promise...
      ws.on('message', (data) => {
        d2 = Array.isArray(data) ? Buffer.concat(data).toString() : Buffer.from(data).toString();
        done2();
      });
    });
    let d3 = '';
    const p3 = new Promise<void>((done3) => {
      // Note: do not put expect inside a promise...
      ws.on('message', (data) => {
        d3 = Array.isArray(data) ? Buffer.concat(data).toString() : Buffer.from(data).toString();
        done3();
      });
      ws.receive('hello');
    });
    await Promise.all([p2, p3]);
    expect(d2).toEqual('hello');
    expect(d3).toEqual('hello');
  });
});

describe('MockWebSocketServer', () => {
  const fakeURL = 'fakeURL-1';
  const wss = new MockWebSocketServer(fakeURL);

  it('allows a MockWebSocket to connect', () => {
    const ws = new MockIWebSocket(fakeURL, 'socket-1');
    expect(wss.socketsClientToServer.has(ws)).toEqual(true);
  });

  describe('MockWebSocket', () => {
    it('signals the connection is open and has state OPEN', async () => {
      const ws = new MockIWebSocket(fakeURL, 'socket-2');
      let b = undefined;
      const p = new Promise<void>((resolve) => {
        // Note: do not put expect inside a promise...
        ws.on('open', () => {
          b = wss.socketsClientToServer.has(ws);
          resolve();
        });
      });
      await p;
      expect(b).toBe(true);
      expect(ws.readyState).toEqual(1);
    });
  });

  it('delivers a message from client to server and server to client', async () => {
    const ws3 = new MockIWebSocket(fakeURL, 'socket-3');
    const ws3ServerEnd = wss.socketsClientToServer.get(ws3);
    expect(ws3ServerEnd).toBeDefined();
    expect(ws3ServerEnd?.end).toEqual('server');
    let d = '';
    const p = new Promise<void>((resolve) => {
      // Note: do not put expect inside a promise...
      ws3ServerEnd?.on('message', (data) => {
        d = Array.isArray(data) ? Buffer.concat(data).toString() : Buffer.from(data).toString();
        resolve();
      });
      ws3.send('hello again!');
    });
    await p;
    expect(d).toEqual('hello again!');
    //
    d = '';
    const p2 = new Promise<void>((resolve) => {
      // Note: do not put expect inside a promise...
      ws3.on('message', (data) => {
        d = Array.isArray(data) ? Buffer.concat(data).toString() : Buffer.from(data).toString();
        resolve();
      });
      ws3ServerEnd?.send('from me as well');
    });
    await p2;
    expect(d).toEqual('from me as well');
  });
  it('throws an error when a MockWebSocket tries to connect twice', () => {
    expect(() => {
      const wss = new MockWebSocketServer(fakeURL);
      wss;
    }).toThrow();
  });
});

describe('DummyWebSocket', () => {
  const dws = new DummyWebSocket('fakeURL');
  it('throws an error on close', () => {
    expect(() => {
      dws.close();
    }).toThrow();
  });
  it('throws an error on ping', () => {
    expect(() => {
      dws.ping();
    }).toThrow();
  });
  it('throws an error on pong', () => {
    expect(() => {
      dws.pong();
    }).toThrow();
  });
  it('throws an error on send', () => {
    expect(() => {
      dws.send('hello');
    }).toThrow();
  });
  it('throws an error on terminate', () => {
    expect(() => {
      dws.terminate();
    }).toThrow();
  });
  it('throws an error on pause', () => {
    expect(() => {
      dws.pause();
    }).toThrow();
  });
  it('throws an error on resume', () => {
    expect(() => {
      dws.resume();
    }).toThrow();
  });
  it('throws an error on addEventListener', () => {
    expect(() => {
      dws.addEventListener('message', () => {});
    }).toThrow();
  });
  it('throws an error on removeEventListener', () => {
    expect(() => {
      dws.removeEventListener('message', () => {});
    }).toThrow();
  });
  it('throws an error on unexpected-response', () => {
    expect(() => {
      dws.emit('unexpected-response');
    }).toThrow();
  });
  it('throws an error on addListener', () => {
    expect(() => {
      dws.addListener('message', () => {});
    }).toThrow();
  });
  it('throws an error on removeListener', () => {
    expect(() => {
      dws.removeListener('message', () => {});
    }).toThrow();
  });
  it('throws an error on removeAllListeners', () => {
    expect(() => {
      dws.removeAllListeners('message');
    }).toThrow();
  });
  it('throws an error on setMaxListeners', () => {
    expect(() => {
      dws.setMaxListeners(1);
    }).toThrow();
  });
  it('throws an error on getMaxListeners', () => {
    expect(() => {
      dws.getMaxListeners();
    }).toThrow();
  });
  it('throws an error on listeners', () => {
    expect(() => {
      dws.listeners('message');
    }).toThrow();
  });
  it('throws an error on rawListeners', () => {
    expect(() => {
      dws.rawListeners('message');
    }).toThrow();
  });
  it('throws an error on emit', () => {
    expect(() => {
      dws.emit('message', 'hello');
    }).toThrow();
  });
  it('throws an error on listenerCount', () => {
    expect(() => {
      dws.listenerCount('message');
    }).toThrow();
  });
  it('throws an error on prependListener', () => {
    expect(() => {
      dws.prependListener('message', () => {});
    }).toThrow();
  });
  it('throws an error on prependONceListener', () => {
    expect(() => {
      dws.prependOnceListener('message', () => {});
    }).toThrow();
  });
  it('throws an error on eventNames', () => {
    const ws = new DummyWebSocket('fakeURL');
    expect(() => {
      ws.eventNames();
    }).toThrow();
  });
});
