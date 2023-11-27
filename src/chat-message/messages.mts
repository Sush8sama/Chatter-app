// @author Joran Dams, Luna Mei Baeyens
// @date 2023-11-06

import { Query } from '../database/queries.mjs';
import type { Channel, Message } from '../database/interfaces.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import type { MessageResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import { getActiveUsers } from '../help-functions/active-users/activer-users.mjs';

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
  const getReceiver = db.getUser(message.to);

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
    if (getReceiver !== undefined && channel_of_message !== undefined) {
      if (getReceiver.channels.indexOf(channel_of_message.id) === -1) {
        console.log('Receiver not in channel');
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
        sendToPrivateUserInChannel(message, db);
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
      sendToAllUsersInChannel(message, db);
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

function sendToAllUsersInChannel(message: MessageInfo, db: Query) {
  db.loadUsersAndChannels();
  const channel = db.getChannel(message.channel);
  if (channel !== undefined) {
    const channelUsers = channel.users;
    for (const user of channelUsers) {
      const activeUsers = getActiveUsers();
      for (const client_ws of activeUsers) {
        if (client_ws.userID === user) {
          const response: MessageResponse = {
            action: 'all',
            sender: message.sender,
            channel: message.channel,
            message: message.msg,
          };
          sendData(JSON.stringify(response), 'MessageResponse', client_ws.ws);
        }
      }
    }
  }
}

function sendToPrivateUserInChannel(message: MessageInfo, db: Query) {
  db.loadUsersAndChannels();
  const sendTo = [message.sender, message.to];
  for (const user of sendTo) {
    const activeUsers = getActiveUsers();
    for (const client_ws of activeUsers) {
      if (client_ws.userID === user) {
        const response: MessageResponse = {
          action: 'private',
          sender: message.sender,
          channel: message.channel,
          message: message.msg,
        };
        sendData(JSON.stringify(response), 'MessageResponse', client_ws.ws);
      }
    }
  }
}
