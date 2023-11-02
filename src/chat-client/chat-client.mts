import WebSocket from 'ws';
import { s } from '../lib/foo.mjs';
import { sendUserMessages } from './chat-client-send-messages.mjs';
import { boolean } from 'zod';

const ws = new WebSocket('ws://127.0.0.1:8080/');

ws.on('open', () => {
  ws.send('something');
});

ws.on('message', (data) => {
  console.log('received: %s', data);
});

//console.log('hi');
//console.log(s);

async function main() {
  await sendUserMessages();
}

main()
  .then(() => {
    console.log('Sending completed.');
  })
  .catch((error) => {
    console.error('Error: ', error);
  });

export default ws;
