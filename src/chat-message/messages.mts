// @author Joran Dams, Luna Mei Baeyens
// @date 2023-11-06

import { Query } from '../database/queries.mjs';
import type { Channel, Message } from '../database/interfaces.mjs';
import { MessageInfo } from '../help-functions/type-parsing/protocol-types.mjs';
import type { ChatServer } from '../chat-server/chat-server.mjs';
import { showAllChannelMessages } from '../chat-channel/channels.mjs';

export const availableColors: string[] = [
  '\x1b[34m',
  '\x1b[35m',
  '\x1b[36m',
  '\x1b[33m',
  '\x1b[31m',
  '\x1b[32m',
  '\x1b[90m',
];
export const white: string = '\x1b[37m';

//handles message of type Messageinfo
export async function handleSendMessage(message: MessageInfo, goal: string, db: Query, chatServer: ChatServer) {
  db.loadUsersAndChannels();
  const channel_of_message = db.getChannel(message.channel);
  //if the person who it's send to doesn't exist, to-field is empty
  const getSender = db.getUser(message.sender);
  await db.saveUsersAndChannels();
  if (
    channel_of_message === undefined ||
    getSender === undefined ||
    getSender.channels.indexOf(channel_of_message.id) === -1
  ) {
    return;
  } else if (channel_of_message !== undefined) {
    const newMessage: Message = {
      //to-field undefined
      M_id: message.M_id,
      sender: message.sender,
      msg: message.msg,
      time: message.time,
      channel: channel_of_message.id,
    };
    await fixChannels(newMessage, db, channel_of_message);
    await sendToAllUsersInChannel(message, goal, db, chatServer);
  }
}

async function fixChannels(newMessage: Message, db: Query, channel_of_message: Channel) {
  db.loadUsersAndChannels();
  await db.addMessage(newMessage);
  if (channel_of_message !== undefined) {
    channel_of_message.messages.push(newMessage.M_id);
    db.updateChannel(channel_of_message);
  }
  await db.storeAllMessages();
  await db.saveUsersAndChannels();
}

async function sendToAllUsersInChannel(message: MessageInfo, goal: string, db: Query, chatServer: ChatServer) {
  db.loadUsersAndChannels();
  const channel = db.getChannel(message.channel);
  if (channel !== undefined) {
    const channelUsers = channel.users;
    for (const user of channelUsers) {
      if (goal !== 'open') {
        goal = 'send';
      }
      await showAllChannelMessages(user, goal, channel, db, chatServer);
    }
  }
}
