import WebSocket from 'ws';
import { parseMessageFromServer, sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { printUserOpenChannel, sendUserMessages } from './chat-client-send-messages.mjs';
import { connect } from '../help-functions/login/login.mjs';
import { argv } from 'process';
//const ws = new WebSocket('ws://127.0.0.1:8080/');

let address = 'wss://127.0.0.1:8080/';
if (argv.length > 2 && argv[2] === 'remote') address = 'wss://52.146.146.132:8080/';

const ws = new WebSocket(address, { rejectUnauthorized: false });
let userOpenChannel: string | undefined;


ws.on('open', () => {
  loginScreen();
});

//e.g. when using ctrl+C in terminal
process.on('SIGINT', () => {
  console.log('\rReceived SIGINT: starting logout.');
  clientStop();
});

//result of kill command in linux
process.on('SIGTERM', () => {
  console.log('\rReceived SIGTERM: starting logout.');
  clientStop();
});

//result of lost connection
process.on('SIGHUP', () => {
  console.log('\rReceived SIGHUP: starting logout.');
  clientStop();
});

//e.g. when using ctrl+C in terminal
process.on('SIGTSTP', () => {
  console.log('\rReceived SIGTSTP: starting logout.');
  clientStop();
});

//result of ctrl+break
process.on('SIGBREAK', () => {
  console.log('\rReceived SIGBREAK: starting logout.');
  clientStop();
});

//shuts down server by adding all info to dB and closing process + websocket
function clientStop() {
  sendData(JSON.stringify(''), 'LogoutInfo', ws);
  process.exit(0);
}

function enableMessaging() {
  sendUserMessages(ws)
    .then(() => {
      process.exit();
    })
    .catch((error) => {
      console.error('Error: ', error);
    });
}

function loginScreen() {
  const p = connect(ws);
  void p.then(() => {
    console.log('');
  });
}

ws.on('message', (data) => {
  const parsed = parseMessageFromServer(data, ws);
  if (parsed !== undefined) {
    const parsedList: string[] = parsed.split('$$');
    switch (parsedList[0]) {
      case 'login': {
        console.log('Connecting...');
        if (parsedList[1] === 'true') {
          console.log(`Login succeeded. You are now in main. Type 'help' to see all available commands.\n`);
          enableMessaging();
        } else {
          console.log('Failed to log in. Reason: ' + parsedList[2] + '\n');
          loginScreen();
        }
        return;
      }
      case 'register': {
        console.log('Connecting...');
        if (parsedList[1] === 'true') {
          console.log(`Registration succeeded. You are now in main. Type 'help' to see all available commands.\n`);
          enableMessaging();
        } else {
          console.log('Failed to register. Reason: ' + parsedList[2] + '\n');
          loginScreen();
        }
        return;
      }
      case 'send_private': {
        console.log('\r' + parsedList[1] + '\n');
        process.stdout.write(printUserOpenChannel());
        return;
      }
      case 'channel': {
        console.log('\r' + parsedList[1] + '\n');
        process.stdout.write(printUserOpenChannel());
        return;
      }
      case 'open': {
        console.log('\r' + parsedList[1] + '\n');
        if (parsedList[1] !== undefined) {
          const tmp = parsedList[1].split(' ').pop();
          if (tmp !== undefined && parsedList[1].split(' ')[0] !== 'Failed') {
            userOpenChannel = tmp.slice(1, tmp.length - 2);
          }
        }
        process.stdout.write(printUserOpenChannel());
        return;
      }
      case 'close': {
        console.log('\r' + parsedList[1] + '\n');
        userOpenChannel = undefined;
        process.stdout.write(printUserOpenChannel());
        return;
      }
      case 'ViewResponse': {
        switch (parsedList[1]) {
          case 'channels': {
            if (parsedList[2] === '') {
              console.log('\rYou have not joined any channels.');
            } else {
              console.log('\rYou have joined the following channels:');
              parsedList.pop();
              for (const channel of parsedList.splice(2)) {
                console.log(' - ' + channel);
              }
            }
            console.log('');
            process.stdout.write(printUserOpenChannel());
            break;
          }
          case 'users': {
            console.log('\rThis channel has the following users:');
            parsedList.pop();
            for (const user of parsedList.splice(2)) {
              console.log(' - ' + user);
            }
            console.log('');
            process.stdout.write(printUserOpenChannel());
            break;
          }
          case 'friends': {
            if (parsedList[2] === '') {
              console.log('\rYou have no friends.');
            } else {
              console.log('\rYou are friends with the following users:');
              parsedList.pop();
              for (const channel of parsedList.splice(2)) {
                console.log(' - ' + channel);
              }
            }
            console.log('');
            process.stdout.write(printUserOpenChannel());
            break;
          }
          case 'friend_requests': {
            if (parsedList[2] === '') {
              console.log('\rYou have no friend requests.');
            } else {
              console.log('\rYou have friend requests from the following users:');
              parsedList.pop();
              for (const channel of parsedList.splice(2)) {
                console.log(' - ' + channel);
              }
            }
            console.log('');
            process.stdout.write(printUserOpenChannel());
            break;
          }
          case 'invites': {
            if (parsedList[2] === '') {
              console.log('\rYou have no invites.');
            } else {
              console.log('\rYou have invites from the following users for the following channels:');
              parsedList.pop();
              for (const invite of parsedList.splice(2)) {
                console.log(' - ' + invite);
              }
            }
            console.log('');
            process.stdout.write(printUserOpenChannel());
            break;
          }
        }
        return;
      }
      case 'MessageResponse': {
        let padding: string = '';
        if (
          parsedList[2] !== undefined &&
          parsedList[4] !== undefined &&
          parsedList[2].length + parsedList[4].length + 2 < 22
        ) {
          padding = ' '.repeat(22 - parsedList[2].length - parsedList[4].length - 2);
        }
        if (parsedList[1] === 'all') {
          if (parsedList[3] === getUserOpenChannel()) {
            console.log('\r\x1b[1m%s\x1b[0m', parsedList[2], parsedList[4], padding);
          } else {
            console.log('\rYou have a new message in channel \x1b[1m%s\x1b[0m.', parsedList[3]);
          }
          console.log('');
          process.stdout.write(printUserOpenChannel());
        } else if (parsedList[1] === 'private') {
          if (parsedList[3] === getUserOpenChannel()) {
            console.log(`\r\x1b[1m%s\x1b[0m`, parsedList[2], parsedList[4], padding);
          } else {
            console.log('\rYou have a new private message in channel \x1b[1m%s\x1b[0m', parsedList[3]);
          }
          console.log('');
          process.stdout.write(printUserOpenChannel());
        } else if (parsedList[1] === 'open') {
          console.log('\r\x1b[1m%s\x1b[0m', parsedList[2], parsedList[4], padding);
          console.log('');
          process.stdout.write(printUserOpenChannel());
        }
        return;
      }
      case 'MessageLookupResponse': {
        console.log('\x1b[36m', '\rThe message closest to the given time:', '\x1b[0m');
        console.log(parsedList[1] + '\n');
        console.log('\x1b[36m', '\rOther messages close to the given time:', '\x1b[0m');
        for (const str of parsedList.slice(2)) {
          console.log(str);
        }
        process.stdout.write(printUserOpenChannel());
        return;
      }
      case 'FriendResponse': {
        console.log('\r' + parsedList[1] + '\n');
        process.stdout.write(printUserOpenChannel());
        return;
      }
      case 'InviteResponse': {
        console.log('\r' + parsedList[1] + '\n');
        process.stdout.write(printUserOpenChannel());
        return;
      }
    }
  }
});

export function setUserOpenChannel(channel: string | undefined) {
  userOpenChannel = channel;
}

export function getUserOpenChannel(): string | undefined {
  return userOpenChannel;
}
