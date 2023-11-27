import WebSocket from 'ws';
import { parseMessageFromServer } from '../help-functions/type-parsing/data-parser.mjs';
import { sendUserMessages } from './chat-client-send-messages.mjs';
import { readFileSync } from 'fs';

//const ws = new WebSocket('ws://127.0.0.1:8080/');

const ws = new WebSocket('wss://127.0.0.1:8080/', { rejectUnauthorized: false });

ws.on('open', () => {
  enableMessaging();
  //ws.send('something');
});

function enableMessaging() {
  main()
    .then(() => {
      console.log('');
      process.exit();
    })
    .catch((error) => {
      console.error('Error: ', error);
    });
}

ws.on('message', (data) => {
  const parsed = parseMessageFromServer(data, ws);
  if (parsed !== undefined) {
    const parsedList: string[] = parsed.split('$$');
    //console.log(parsedList[2]);
    switch (parsedList[0]) {
      case 'channel': {
        console.log('\r' + parsedList[1] + '\n');
        process.stdout.write('> ');
        break;
      }
      case 'ViewChannelResponse': {
        console.log('\rYou have joined the following channels:');
        parsedList.pop();
        for (const channel of parsedList.splice(1)) {
          console.log(' - ' + channel);
        }
        console.log('');
        process.stdout.write('> ');
        break;
      }
    }
  }
});

//console.log('hi');
//console.log(s);

async function main() {
  await sendUserMessages(ws);
}
