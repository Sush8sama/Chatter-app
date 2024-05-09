// @author Luna Mei Baeyens, Joran Dams
// @date 2023-10-30

import { ChatServer } from '../chat-server/chat-server.mjs';
import { Query } from '../database/queries.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import {
  ChannelResponse,
  MessageInfo,
  MessageList,
  MessageResponse,
  Notification,
} from '../help-functions/type-parsing/protocol-types.mjs';
import type { IWebSocket } from '../protocol/ws-interface.mjs';
import type { Channel } from '../database/interfaces.mjs';
import { availableColors, white } from '../chat-message/messages.mjs';

export interface ChannelInfo {
  channelName: string;
  channelID: string;
  user: string;
  action: string;
}

interface OpenedChannel {
  [user: string]: { channel: string };
}

/**
 * Creates a new channel.
 * Takes ChannelInfo, database and IWebSocket of user who creates channel as input.
 */
export async function createChannel(
  channel: ChannelInfo,
  db: Query,
  ws: IWebSocket,
  isEncrypted: boolean = false,
  isInviteOnly: boolean = false,
) {
  db.loadUsersAndChannels();
  const response: ChannelResponse = {
    goal: 'create',
    message: '',
    isSucces: false,
  };
  const oldChannel = db.getChannel(channel.channelID);
  if (oldChannel === undefined) {
    if (channel.channelName.length <= 20) {
      if (isInviteOnly) {
        const newChannel: Channel = {
          name: channel.channelName + 'InviteOnly'.repeat(3),
          id: channel.channelID,
          users: [channel.user],
          messages: [],
          files: [],
          isEncrypted: isEncrypted, // TODO: remove if false?
        };
        db.addChannel(newChannel);
        response.message = channel.channelName;
        response.isSucces = true;
      } else {
        const newChannel: Channel = {
          name: channel.channelName,
          id: channel.channelID,
          users: [channel.user],
          messages: [],
          files: [],
          isEncrypted: isEncrypted, // TODO: remove if false?
        };
        db.addChannel(newChannel);
        response.message = channel.channelName;
        response.isSucces = true;
      }
    } else {
      response.message =
        `Failed to create channel '` +
        channel.channelName +
        `'. Reason: channel name is too long (max. 20 characters).`;
    }
  } else {
    response.message = `Failed to create channel '` + channel.channelName + `'. Reason: channel already exists.`;
  }
  sendData(JSON.stringify(response), 'ChannelResponse', ws);
  await db.saveUsersAndChannels();
}

const userOpenedChannel: OpenedChannel = {};

/**
 * Adds a user to a channel if they both exist and sends a message when joining is completed.
 * Takes ChannelInfo, database and websocket of joining user as input.
 */
export async function joinChannel(channelRequest: ChannelInfo, db: Query, ws: IWebSocket, chatServer: ChatServer) {
  db.loadUsersAndChannels();
  let response: ChannelResponse;
  const oldChannel = db.getChannel(channelRequest.channelID);
  const oldUser = db.getUser(channelRequest.user);
  let channel = channelRequest.channelName;
  if (channel.length > 20 && channel.endsWith('InviteOnly')) {
    const tmp = channel.split('InviteOnlyInviteOnlyInviteOnly')[0];
    if (tmp !== undefined) {
      channel = tmp;
    }
  }
  if (oldChannel !== undefined && oldUser !== undefined) {
    if (oldChannel.users.indexOf(channelRequest.user) === -1) {
      oldChannel.users.push(channelRequest.user);
      oldUser.channels.push(channelRequest.channelID);
      const wasInvited = oldUser.invites.filter((invite) => invite.channel === oldChannel.id);
      console.log(wasInvited);
      if (wasInvited.length > 0 && wasInvited[0] !== undefined) {
        oldUser.invites.splice(oldUser.invites.indexOf(wasInvited[0], 0), 1);
        console.log(oldUser);
      }
      db.updateUser(oldUser);
      db.updateChannel(oldChannel);
      await db.saveUsersAndChannels();
      response = {
        goal: 'joinChannel',
        message: channel,
        isSucces: true,
      };
      channelRequest.channelName = channel;
      sendToAllJoinedUsers(channelRequest, db, chatServer);
    } else {
      response = {
        goal: 'joinChannel',
        message: `Failed to join channel '` + channel + `'. Reason: already in channel.`,
        isSucces: false,
      };
    }
  } else {
    response = {
      goal: 'joinChannel',
      message: `Failed to join channel '` + channel + `'. Reason: channel does not exist.`,
      isSucces: false,
    };
  }
  sendData(JSON.stringify(response), 'ChannelResponse', ws);
}

/**
 * Removes a user from a channel if they both exist and sends a message when leaving is completed.
 * Takes ChannelInfo, database and websocket of leaving user as input.
 */
export async function leaveChannel(channelRequest: ChannelInfo, db: Query, ws: IWebSocket, chatServer: ChatServer) {
  db.loadUsersAndChannels();
  const oldChannel = db.getChannel(channelRequest.channelID);
  const oldUser = db.getUser(channelRequest.user);
  const response = {
    goal: 'leaveChannel',
    message: '',
    isSucces: false,
  };
  let channel = channelRequest.channelName;
  if (channel.length > 20 && channel.endsWith('InviteOnly')) {
    const tmp = channel.split('InviteOnlyInviteOnlyInviteOnly')[0];
    if (tmp !== undefined) {
      channel = tmp;
    }
  }
  if (oldChannel !== undefined && oldUser !== undefined) {
    if (oldUser.channels.indexOf(oldChannel.id) === -1) {
      response.message = `Failed to leave channel '` + channel + `'. Reason: you are not in this channel.`;
    } else {
      for (const user of oldChannel.users) {
        if (channelRequest.user === user) {
          oldChannel.users.splice(oldChannel.users.indexOf(channelRequest.user, 0), 1);
          oldUser.channels.splice(oldUser.channels.indexOf(channelRequest.channelID, 0), 1);
          db.updateUser(oldUser);
          db.updateChannel(oldChannel);
          await db.saveUsersAndChannels();
        }
      }
      sendToAllJoinedUsers(channelRequest, db, chatServer);
      response.message = `You left channel '` + channel + `'.`;
      response.isSucces = true;
    }
  } else {
    response.message = `Failed to leave channel '` + channel + `'. Reason: channel does not exist.`;
  }
  await db.saveUsersAndChannels();
  sendData(JSON.stringify(response), 'ChannelResponse', ws);
}

export async function openChannel(
  channelRequest: ChannelInfo,
  db: Query,
  ws: IWebSocket,
  chatServer: ChatServer,
): Promise<boolean> {
  let state: boolean = false;
  db.loadUsersAndChannels();
  let response: ChannelResponse;
  let channel = db.getChannel(channelRequest.channelID);
  let channelName = channelRequest.channelID;
  if (channelRequest.channelID.endsWith('InviteOnlyInviteOnlyInviteOnly')) {
    if (channelRequest.channelID.split('InviteOnlyInviteOnlyInviteOnly')[0] !== undefined) {
      channelName = channelRequest.channelID.split('InviteOnlyInviteOnlyInviteOnly')[0]!;
      channel = db.getChannel(channelName);
    }
  }
  if (channel !== undefined) {
    if (channel.users.indexOf(channelRequest.user) > -1) {
      response = {
        goal: 'open',
        message: `${channelName}`,
        isSucces: true,
      };
      state = true;
      if (channel.isEncrypted) {
        const publicKeys = db.getPublicKeysFromUsers(channel.users);
        if (publicKeys !== undefined && publicKeys.size > 0) {
          const data = JSON.stringify(Array.from(publicKeys.entries()));
          response.data = data;
        } else {
          response = {
            goal: 'open',
            message: `Failed to open channel '` + channelRequest.channelName + `'. Reason: failed to load public keys.`,
            isSucces: false,
          };
          state = false;
        }
      }
    } else {
      response = {
        goal: 'open',
        message: `Failed to open channel '` + channelRequest.channelName + `'. Reason: not in channel.`,
        isSucces: false,
      };
    }
    if (response.isSucces) {
      await showAllChannelMessages(channelRequest.user, 'open', channel, db, chatServer);
    }
  } else {
    response = {
      goal: 'open',
      message: `Failed to open channel '` + channelRequest.channelName + `'. Reason: channel does not exist.`,
      isSucces: false,
    };
  }
  sendData(JSON.stringify(response), 'ChannelResponse', ws);
  return state;
}

export function closeChannel(channelRequest: ChannelInfo, db: Query, ws: IWebSocket): boolean {
  db.loadUsersAndChannels();
  let state: boolean = false;
  let response: ChannelResponse;
  const channel = db.getChannel(channelRequest.channelID);
  if (channel !== undefined) {
    if (channel.users.indexOf(channelRequest.user) > -1) {
      delete userOpenedChannel[channelRequest.user];
      response = {
        goal: 'close',
        message: channelRequest.channelName,
        isSucces: true,
      };
      state = true;
    } else {
      response = {
        goal: 'close',
        message: `Failed to close channel '` + channelRequest.channelName + `'. Reason: not in channel.`,
        isSucces: false,
      };
    }
  } else {
    response = {
      goal: 'close',
      message: `Failed to close channel '` + channelRequest.channelName + `'. Reason: channel does not exist.`,
      isSucces: false,
    };
  }
  sendData(JSON.stringify(response), 'ChannelResponse', ws);
  return state;
}

/**
 * Sends to all active users (except this user) that this user joined the channel.
 * Takes ChannelInfo and database as input.
 */
function sendToAllJoinedUsers(channelRequest: ChannelInfo, db: Query, chatServer: ChatServer) {
  db.loadUsersAndChannels();
  // let message = '';
  // if (channelRequest.action === 'join') {
  //   message = `'${channelRequest.user}' joined channel '${channelRequest.channelName}'`;
  // } else if (channelRequest.action === 'leave') {
  //   message = `'${channelRequest.user}' left channel '${channelRequest.channelName}'`;
  // }
  // const response: ChannelResponse = {
  //   goal: channelRequest.action,
  //   message: message,
  //   isSucces: true,
  // };

  const response: Notification = {
    channel: channelRequest.channelName,
    user: channelRequest.user,
    type: 'channel',
    action: channelRequest.action,
  };

  const channel = db.getChannel(channelRequest.channelID);
  if (channel !== undefined) {
    if (channel.isEncrypted) {
      const publicKeys = db.getPublicKeysFromUsers([channelRequest.user]);
      if (publicKeys !== undefined) {
        const data = JSON.stringify(Array.from(publicKeys.entries()));
        response.data = data;
      }
    }

    const channelUsers = channel.users;
    channelUsers
      .filter((user) => user !== channelRequest.user)
      .forEach((filteredUser) => {
        const client_ws = chatServer.getUserById(filteredUser);
        if (client_ws !== undefined) {
          sendData(JSON.stringify(response), 'Notification', client_ws);
        }
      });
  }
}

export async function showAllChannelMessages(
  user: string,
  goal: string,
  channel: Channel,
  db: Query,
  chatServer: ChatServer,
) {
  const messages = await db.loadMessagesFrom(channel.id);
  const allMessages: MessageInfo[] = [];
  if (messages !== undefined && messages.length > 0) {
    for (const message of messages) {
      if (message !== undefined) {
        const currMessage: MessageInfo = MessageInfo.parse({
          M_id: message.M_id,
          time: message.time,
          sender: message.sender,
          to: '',
          msg: message.msg,
          channel: message.channel,
          action: '',
        });
        if (message.to === undefined) {
          currMessage.to = user;
          currMessage.action = 'show';
        } else if (message.to === user || message.sender === user) {
          currMessage.to = message.to;
          currMessage.action = 'show_private';
        }
        allMessages.push(currMessage);
      }
    }
    sendOpenChannelMessages(user, channel.name, goal, allMessages, db, chatServer);
  }
}

function sendOpenChannelMessages(
  user: string,
  channel: string,
  goal: string,
  messages: MessageInfo[],
  db: Query,
  chatServer: ChatServer,
) {
  db.loadUsersAndChannels();
  const allMessages: MessageList = { channel: channel, list: [] };
  for (const message of messages) {
    let nickname: string;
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
    let currSender: string;
    if (message.action === 'show_private') {
      currSender = color + nickname + ' (private):' + white;
    } else {
      currSender = color + nickname + ':' + white;
    }
    const response: MessageResponse = {
      goal: goal,
      sender: currSender,
      channel: message.channel,
      message: '',
      time: message.time,
    };
    if (typeof message.msg === 'string') {
      // not encrypted
      response.message = message.msg;
    } else {
      // encrypted
      const encryptedMsg: string | undefined = message.msg.find(
        (element: [string, string]) => element[0] === user,
      )?.[1];
      if (encryptedMsg === undefined) {
        continue;
      }
      response.message = encryptedMsg;
      response.isEncrypted = true;
    }
    allMessages.list.push(response);
  }
  const client_ws = chatServer.getUserById(user);
  if (client_ws !== undefined) {
    sendData(JSON.stringify(allMessages), 'MessageList', client_ws);
  }
}
