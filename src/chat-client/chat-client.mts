import WebSocket from 'ws';
import { parseMessageFromServer } from '../help-functions/type-parsing/data-parser.mjs';
import { sendUserMessages } from './chat-client-send-messages.mjs';

const ws = new WebSocket('ws://127.0.0.1:8080/');

async function main() {
  ws.on('open', () => {
    //ws.send('something');
  });
  ws.on('message', (data) => {
    parseMessageFromServer(data, ws);
  });
  await sendUserMessages();
}

main()
  .then(() => {
    console.log('');
    process.exit();
  })
  .catch((error) => {
    console.error('Error: ', error);
  });

export default ws;
