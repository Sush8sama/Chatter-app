// @author Luna Mei Baeyens, Joran Dams
// @date 2023-10-30

import { Query } from '../database/queries.mjs';
import { getActiveUsers } from '../help-functions/active-users/activer-users.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import type { ChannelResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import type { IWebSocket } from '../protocol/ws-interface.mjs';

export interface ChannelInfo {
  channelName: string;
  channelID: string;
  user: string;
  action: string;
}

/**
 * Adds a user to a channel if they both exist and sends a message when joining is completed.
 * Takes ChannelInfo, database and websocket of joining user as input.
 * TODO: only add user once (now unlimited)
 */
export function joinChannel(channelRequest: ChannelInfo, db: Query, ws: IWebSocket) {
  db.loadUsersAndChannels();
  let response: ChannelResponse;
  const oldChannel = db.getChannel(channelRequest.channelID);
  if (oldChannel !== undefined) {
    oldChannel.users.push(channelRequest.user);
    db.updateChannel(oldChannel);
    checkJoinedUser(channelRequest, db);
    db.saveUsersAndChannels();
    response = {
      goal: 'channel',
      message: `You joined channel '` + channelRequest.channelName + `'.`,
    };
    sendToAllJoinedUsers(channelRequest, db);
  } else {
    response = {
      goal: 'channel',
      message: `Failed to join channel '` + channelRequest.channelName + `'. Reason: channel does not exist.`,
    };
  }
  sendData(JSON.stringify(response), 'ChannelResponse', ws);
}

/**
 * Removes a user from a channel if they both exist and sends a message when leaving is completed.
 * Takes ChannelInfo, database and websocket of leaving user as input.
 */
export function leaveChannel(channelRequest: ChannelInfo, db: Query, ws: IWebSocket) {
  db.loadUsersAndChannels();
  let response: ChannelResponse;
  const oldChannel = db.getChannel(channelRequest.channelID);
  if (oldChannel !== undefined) {
    for (const user of oldChannel.users) {
      if (channelRequest.user === user) {
        oldChannel.users.splice(oldChannel.users.indexOf(channelRequest.user, 0), 1);
        db.updateChannel(oldChannel);
        checkLeftUser(channelRequest, db);
      }
    }
    sendToAllJoinedUsers(channelRequest, db);
    response = {
      goal: 'channel',
      message: `You left channel '` + channelRequest.channelName + `'.`,
    };
  } else {
    response = {
      goal: 'channel',
      message: `Failed to leave channel '` + channelRequest.channelName + `'. Reason: channel does not exist.`,
    };
  }
  sendData(JSON.stringify(response), 'ChannelResponse', ws);
  db.saveUsersAndChannels();
}

/**
 * Checks if user is in the database and updates the joined channels of the user.
 * Takes ChannelInfo and database as input.
 */
function checkJoinedUser(channelRequest: ChannelInfo, db: Query) {
  const oldUser = db.getUser(channelRequest.user);
  if (oldUser !== undefined) {
    oldUser.channels.push(channelRequest.channelID);
    db.updateUser(oldUser);
    db.saveUsersAndChannels();
  }
}

/**
 * Checks if user is in the database and removes this channel out of the joined channels of this user.
 * Takes ChannelInfo and database as input.
 */
function checkLeftUser(channelRequest: ChannelInfo, db: Query) {
  const oldUser = db.getUser(channelRequest.user);
  if (oldUser !== undefined) {
    oldUser.channels.splice(oldUser.channels.indexOf(channelRequest.channelID, 0), 1);
    db.updateUser(oldUser);
    db.saveUsersAndChannels();
  }
}

/**
 * Sends to all active users (except this user) that this user joined the channel.
 * Takes ChannelInfo and database as input.
 */
function sendToAllJoinedUsers(channelRequest: ChannelInfo, db: Query) {
  db.loadUsersAndChannels();
  const channel = db.getChannel(channelRequest.channelID);
  if (channel !== undefined) {
    const channelUsers = channel.users;
    const activeUsers = getActiveUsers();
    channelUsers
      .filter((user) => user !== channelRequest.user)
      .forEach((filteredUser) => {
        const client_ws = activeUsers.find((ws) => ws.userID === filteredUser);
        if (client_ws !== undefined) {
          let message = '';
          if (channelRequest.action === 'join') {
            message = `'${channelRequest.user}' joined channel '${channelRequest.channelName}'.`;
          } else if (channelRequest.action === 'leave') {
            message = `'${channelRequest.user}' left channel '${channelRequest.channelName}'.`;
          }
          const response = {
            goal: 'channel',
            message: message,
          };
          sendData(JSON.stringify(response), 'ChannelResponse', client_ws.ws);
        }
      });
  }
}
