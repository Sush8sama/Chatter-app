// @author Joran Dams, Luna Mei Baeyens
// @date 2023-11-06

import { Query } from '../database/queries.mjs';
import type { Channel, Message } from '../database/interfaces.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { ChannelResponse, MessageInfo, type MessageResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import type { ChatServer } from '../chat-server/chat-server.mjs';
import type { IWebSocket } from '../protocol/ws-interface.mjs';

export const availableColors: string[] = [
  '\x1b[34m',
  '\x1b[35m',
  '\x1b[36m',
  '\x1b[37m',
  '\x1b[33m',
  '\x1b[31m',
  '\x1b[32m',
  '\x1b[90m',
];
export const white: string = '\x1b[37m';

//handles message of type Messageinfo
export async function handleSendMessage(message: MessageInfo, db: Query, chatServer: ChatServer) {
  db.loadUsersAndChannels();
  const channel_of_message = db.getChannel(message.channel);
  //if the person who it's send to doesn't exist, to-field is empty
  const getSender = db.getUser(message.sender);
  await db.saveUsersAndChannels();
  if (channel_of_message === undefined) {
    //if channel doesn't exist, message doesn't get added to database
    console.log('Channel === undefined');
  } else if (getSender === undefined) {
    //if sender doesn't exist, message doesn't get added to database
    console.log('Sender === undefined');
  } else if (getSender.channels.indexOf(channel_of_message.id) === -1) {
    //if sender not in channel, message doesn't get added to database
    console.log('Sender not in channel');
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
    sendToAllUsersInChannel(message, db, chatServer);
  }
}

export async function handleSendPrivateMessage(
  message: MessageInfo,
  db: Query,
  chatServer: ChatServer,
  ws: IWebSocket,
) {
  db.loadUsersAndChannels();
  const channel_of_message = db.getChannel(message.channel);
  //if the person who it's send to doesn't exist, to-field is empty
  const target_person = message.to;

  const getReceiver = db.getUser(message.to);
  const getSender = db.getUser(message.sender);

  await db.saveUsersAndChannels();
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
    if (getReceiver === undefined) {
      const messageRespone: ChannelResponse = {
        goal: 'send_private',
        message: `Failed to send private message to '${message.to}'. Reason: user does not exist.`,
      };
      sendData(JSON.stringify(messageRespone), 'ChannelResponse', ws);
    } else if (getReceiver !== undefined && channel_of_message !== undefined) {
      if (getReceiver.channels.indexOf(channel_of_message.id) === -1) {
        const messageRespone: ChannelResponse = {
          goal: 'send_private',
          message: `Failed to send private message to '${message.to}'. Reason: user not in channel.`,
        };
        sendData(JSON.stringify(messageRespone), 'ChannelResponse', ws);
      } else if (getSender.friends.indexOf(getReceiver.user) === -1) {
        const messageRespone: ChannelResponse = {
          goal: 'send_private',
          message: `Failed to send private message to '${message.to}'. Reason: you are not friends.`,
        };
        sendData(JSON.stringify(messageRespone), 'ChannelResponse', ws);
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
        await fixChannels(newMessage, db, channel_of_message);
        sendToPrivateUserInChannel(message, db, chatServer);
      }
    }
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

function sendToAllUsersInChannel(message: MessageInfo, db: Query, chatServer: ChatServer) {
  db.loadUsersAndChannels();
  let nickname = '';
  const currUser = db.getUser(message.sender);
  if (currUser !== undefined && currUser.username !== undefined) {
    nickname = currUser.username;
  } else {
    nickname = message.sender;
  }
  let color: string = white;
  const currChannel = db.getChannel(message.channel);
  if (currChannel !== undefined) {
    const tmp = availableColors[currChannel.users.indexOf(message.sender) % availableColors.length];
    if (tmp !== undefined) {
      color = tmp;
    }
  }
  const response: MessageResponse = {
    action: 'all',
    sender: color + nickname + ':' + white,
    channel: message.channel,
    message: '',
  };

  const channel = db.getChannel(message.channel);
  if (channel !== undefined) {
    const channelUsers = channel.users;
    for (const user of channelUsers) {
      if (user === message.sender) {
        response.action = 'you';
      } else {
        response.action = 'all';
      }
      const client_ws = chatServer.getUserById(user);
      if (client_ws !== undefined) {
        if (typeof message.msg === 'string') {
          // not encrypted
          response.message = message.msg;
        } else {
          // encrypted
          // const encryptedMsg = message.msg.get(user);
          const encryptedMsg = message.msg.find((element) => element[0] === user)?.[1];
          if (encryptedMsg === undefined) {
            continue;
          }
          response.message = encryptedMsg;
          response.isEncrypted = true;
        }
        sendData(JSON.stringify(response), 'MessageResponse', client_ws);
      }
    }
  }
}

export function sendToPrivateUserInChannel(message: MessageInfo, db: Query, chatServer: ChatServer) {
  db.loadUsersAndChannels();
  let nickname = '';
  const currUser = db.getUser(message.sender);
  if (currUser !== undefined && currUser.username !== undefined) {
    nickname = currUser.username;
  } else {
    nickname = message.sender;
  }
  let color: string = white;
  const currChannel = db.getChannel(message.channel);
  if (currChannel !== undefined) {
    const tmp = availableColors[currChannel.users.indexOf(message.sender) % availableColors.length];
    if (tmp !== undefined) {
      color = tmp;
    }
  }
  const response: MessageResponse = {
    action: 'private',
    sender: color + nickname + ' (private):' + white,
    channel: message.channel,
    message: '',
  };
  let sendTo: string[];
  if (message.sender === message.to) {
    sendTo = [message.sender];
  } else {
    sendTo = [message.sender, message.to];
  }
  for (const user of sendTo) {
    const client_ws = chatServer.getUserById(user);
    if (client_ws !== undefined) {
      if (typeof message.msg === 'string') {
        // not encrypted
        response.message = message.msg;
      } else {
        // encrypted
        // const encryptedMsg = message.msg.get(user);
        const encryptedMsg = message.msg.find((element) => element[0] === user)?.[1];
        if (encryptedMsg === undefined) {
          continue;
        }
        response.message = encryptedMsg;
        response.isEncrypted = true;
      }
      sendData(JSON.stringify(response), 'MessageResponse', client_ws);
    }
  }
}
