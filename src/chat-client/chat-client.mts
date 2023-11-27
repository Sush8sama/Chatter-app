import WebSocket from 'ws';
import { parseMessageFromServer } from '../help-functions/type-parsing/data-parser.mjs';
import { sendUserMessages } from './chat-client-send-messages.mjs';
import { connect } from '../help-functions/login/login.mjs';

const ws = new WebSocket('ws://127.0.0.1:8080/');
let userOpenChannel: string | undefined = '';

ws.on('open', () => {
  loginScreen();
  //ws.send('something');
});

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
    console.log('connecting');
  });
}

ws.on('message', (data) => {
  const parsed = parseMessageFromServer(data, ws);
  if (parsed !== undefined) {
    const parsedList: string[] = parsed.split('$$');
    console.log(parsedList[2]);
    switch (parsedList[0]) {
      case 'login': {
        if (parsedList[1] === 'true') {
          enableMessaging();
        } else {
          loginScreen();
        }
        return;
      }
      case 'register': {
        if (parsedList[1] === 'true') {
          enableMessaging();
        } else {
          loginScreen();
        }
        return;
      }
    }
    //console.log(parsedList[2]);
    switch (parsedList[0]) {
      case 'channel': {
        console.log('\r' + parsedList[1] + '\n');
        process.stdout.write(getUserOpenChannel());
        break;
      }
      case 'open': {
        console.log('\r' + parsedList[1] + '\n');
        if (parsedList[1] !== undefined) {
          const tmp = parsedList[1].split(' ').pop();
          if (tmp !== undefined) {
            userOpenChannel = tmp.slice(1, tmp.length - 2);
          }
        }
        process.stdout.write(getUserOpenChannel());
        break;
      }
      case 'close': {
        console.log('\r' + parsedList[1] + '\n');
        userOpenChannel = undefined;
        process.stdout.write(getUserOpenChannel());

        break;
      }
      case 'ViewChannelResponse': {
        console.log('\rYou have joined the following channels:');
        parsedList.pop();
        for (const channel of parsedList.splice(1)) {
          console.log(' - ' + channel);
        }
        console.log('');
        process.stdout.write(getUserOpenChannel());
        break;
      }
      case 'MessageResponse': {
        if (parsedList[1] === 'all') {
          console.log('\r\x1b[1m%s\x1b[0m', parsedList[2] + ` in channel ` + parsedList[3] + `:`, parsedList[4]);
          console.log('');
          process.stdout.write(getUserOpenChannel());
        } else if (parsedList[1] === 'private') {
          console.log(
            `\r\x1b[1m%s\x1b[0m`,
            parsedList[2] + ` in channel ` + parsedList[3] + ` (private):`,
            parsedList[4],
          );
          console.log('');
          process.stdout.write(getUserOpenChannel());
        }
        break;
      }
    }
  }
});

export function getUserOpenChannel(): string {
  if (userOpenChannel === undefined) return ' > ';
  return ' ' + userOpenChannel + ' > ';
}

//console.log('hi');
//console.log(s);
