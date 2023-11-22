import { Query } from '../database/queries.mjs';
import type { Channel, Message } from '../database/interfaces.mjs';

export interface MessageInfo {
  M_id: string;
  time: string;
  sender: string;
  to: string;
  channel: string;
  msg: string;
}

//handles message of type Messageinfo
export function handleMessage(message: MessageInfo, db: Query) {
  let target_person = '';
  const channel_of_message = db.getChannel(message.to);

  //if the person who it's send to doesn't exist, to-field is empty
  if (db.getUser(message.to) !== undefined) {
    target_person = message.to;
  }

  const getSender = db.getUser(message.sender);
  const target_channel = db.getChannel(message.channel);

  if (target_channel === undefined) {
    //if channel doesn't exist, message doesn't get added to database
    console.log('channel does not exist');
  } else if (getSender === undefined) {
    //if sender doesn't exist, message doesn't get added to database
    console.log('sender does not exist');
  } else if (getSender.channels.indexOf(target_channel.id) === -1) {
    //if sender not in channel, message doesn't get added to database
    console.log('Sender not in channel');
  } else {
    //if to-field is defined
    if (target_person !== undefined && channel_of_message !== undefined) {
      const newMessage: Message = {
        //to-field defined
        M_id: message.M_id + ':' + new Date().getSeconds().toString() + ':' + new Date().getMilliseconds().toString(),
        sender: message.sender,
        msg: message.msg,
        time: message.time,
        channel: target_channel.id,
        to: target_person,
      };
      fixChannels(newMessage, db, channel_of_message);
    } else if (channel_of_message !== undefined) {
      const newMessage: Message = {
        //to-field undefined
        M_id: message.M_id + ':' + new Date().getSeconds().toString() + ':' + new Date().getMilliseconds().toString(),
        sender: message.sender,
        msg: message.msg,
        time: message.time,
        channel: target_channel.id,
      };
      fixChannels(newMessage, db, channel_of_message);
    }
  }
}

function fixChannels(newMessage: Message, db: Query, channel_of_message: Channel) {
  db.addMessage(newMessage);
  if (channel_of_message !== undefined) {
    channel_of_message.messages.push(newMessage.M_id);
    db.updateChannel(channel_of_message);
  }
}
