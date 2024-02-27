// @author Luna Mei Baeyens
// @date 2024-02-27

import * as readline from 'readline/promises';
import { printUserOpenChannel } from '../../chat-client/chat-client-send-messages.mjs';
import type { WebSocket } from 'ws';
import { sendData } from '../type-parsing/data-parser.mjs';
import { ChannelInfoSchema, MessageInfo } from '../type-parsing/protocol-types.mjs';
import { getUserOpenChannel } from '../../chat-client/chat-client.mjs';
import { setCursorBottomLeft } from './ui-commands.mjs';

export async function sendMessages(ws: WebSocket) {
  let message = '';
  while (message !== 'close_channel') {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    setCursorBottomLeft();
    message = await rl.question(printUserOpenChannel());
    rl.close();
    if (message !== 'close_channel') {
      const messageInfo: MessageInfo = MessageInfo.parse({
        M_id: 'message - ' + new Date(Date.now()).toUTCString() + new Date(Date.now()).getMilliseconds(),
        time: new Date(Date.now()).toUTCString(),
        sender: '',
        msg: message,
        channel: getUserOpenChannel(),
        to: '',
        action: 'send',
      });

      sendData(JSON.stringify(messageInfo), 'MessageInfo', ws);
    }
  }
  const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
    channelName: getUserOpenChannel(),
    channelID: getUserOpenChannel(),
    user: '',
    action: 'close',
  });
  sendData(JSON.stringify(channel), 'ChannelInfoSchema', ws);
}
