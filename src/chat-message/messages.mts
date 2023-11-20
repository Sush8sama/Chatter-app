import { Query } from '../database/queries.mjs';
import type { Message } from '../database/interfaces.mjs';

export interface MessageInfo {
  M_id: string;
  time: string;
  sender: string;
  to: string;
  channel: string;
  msg: string;
}

export function handleMessage(message: MessageInfo, db: Query) {
  let target_person = '';
  const channel_of_message = db.getChannel(message.to);

  if (db.getUser(message.to) !== undefined) {
    target_person = message.to;

    const getSender = db.getUser(message.sender);
    const target_channel = db.getChannel(message.channel);

    if (target_channel === undefined) {
      console.log('channel does not exist');
    } else if (
      target_channel !== undefined &&
      getSender !== undefined &&
      getSender.channels.indexOf(target_channel.id) === -1
    ) {
      console.log('Sender not in channel');
    } else if (target_person !== 'NULL' && target_channel !== undefined) {
      const newMessage: Message = {
        M_id: message.M_id + ':' + new Date().getSeconds().toString() + ':' + new Date().getMilliseconds().toString(),
        sender: message.sender,
        msg: message.msg,
        time: message.time,
        channel: target_channel.id,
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
}
