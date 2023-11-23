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

  db.loadUsersAndChannels();
  const channel_of_message = db.getChannel(message.channel);

  //if the person who it's send to doesn't exist, to-field is empty
  if (db.getUser(message.to) !== undefined) {
    target_person = message.to;
  }
  const getReciever = db.getUser(message.to);

  const getSender = db.getUser(message.sender);

  db.saveUsersAndChannels();

  if (channel_of_message === undefined) {
    //if channel doesn't exist, message doesn't get added to database
    console.log('Channel === undefined');
  } else if (getSender === undefined) {
    //if sender doesn't exist, message doesn't get added to database
    console.log('Sender === undefined');
  } else if (getSender.channels.indexOf(channel_of_message.id) === -1) {
    //if sender not in channel, message doesn't get added to database
    console.log('Sender not in channel');
  } else {
    //if to-field is defined
    if (getReciever !== undefined && channel_of_message !== undefined) {
      if (getReciever.channels.indexOf(channel_of_message.id) === -1) {
        console.log('Reciever not in channel');
      } else {
        const newMessage: Message = {
          //to-field defined
          M_id: message.M_id,
          sender: message.sender,
          msg: message.msg,
          time: message.time,
          channel: channel_of_message.id,
          to: target_person,
        };
        fixChannels(newMessage, db, channel_of_message);
      }
    } else if (channel_of_message !== undefined) {
      const newMessage: Message = {
        //to-field undefined
        M_id: message.M_id,
        sender: message.sender,
        msg: message.msg,
        time: message.time,
        channel: channel_of_message.id,
      };
      fixChannels(newMessage, db, channel_of_message);
    }
  }
}

function fixChannels(newMessage: Message, db: Query, channel_of_message: Channel) {
  db.loadUsersAndChannels();
  db.addMessage(newMessage);
  if (channel_of_message !== undefined) {
    channel_of_message.messages.push(newMessage.M_id);
    db.updateChannel(channel_of_message);
  }
  db.storeAllMessages();
  db.saveUsersAndChannels();
}
