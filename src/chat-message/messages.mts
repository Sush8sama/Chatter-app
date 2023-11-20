import { Query } from '../database/queries.mjs';
import type { Message } from '../database/interfaces.mjs';

export interface MessageInfo {
  M_id: string;
  time: string;
  sender: string;
  to: string;
  msg: string;
}

const db: Query = new Query(
  './database-files/database-clients-channels.json',
  './database-files/database-messages',
  '../database-files/database-shared-files',
);

export function handleMessage(message: MessageInfo) {
  let target_person = '';
  let target_channel = '';
  const channel_of_message = db.getChannel(message.to);

  if (db.getUser(message.to) !== undefined) {
    target_person = message.to;
  } else {
    target_person = 'NULL';
  }
  if (channel_of_message !== undefined) {
    target_channel = message.to;
  } else {
    target_channel = 'NULL';
  }
  const getSender = db.getUser(message.sender);
  if (target_channel !== 'NULL' && getSender !== undefined && getSender.channels.indexOf(target_channel) === -1) {
    console.log('Sender not in channel');
  } else if (target_person !== 'NULL' && target_channel !== 'NULL') {
    const newMessage: Message = {
      M_id: message.M_id + ':' + new Date().getSeconds().toString() + ':' + new Date().getMilliseconds().toString(),
      sender: message.sender,
      msg: message.msg,
      time: message.time,
      channel: target_channel,
      to: target_person,
    };

    db.addMessage(newMessage);

    if (channel_of_message !== undefined) {
      channel_of_message.messages.push(newMessage.M_id);
      db.updateChannel(channel_of_message);
    }
  } else {
    console.log('Target channel or person does not exist.');
  }
}
