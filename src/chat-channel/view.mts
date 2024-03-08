// @author Luna Mei Baeyens
// @date 2023-11-24

import type { User } from '../database/interfaces.mjs';
import type { Query } from '../database/queries.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { View, ViewResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import type { IWebSocket } from '../protocol/ws-interface.mjs';

/**
 * Sends all the channels back a user joined.
 * Takes View, db & ws as input.
 */
export function viewChannels(viewChannel: View, db: Query, ws: IWebSocket): string[] {
  db.loadUsersAndChannels();
  const user: User | undefined = db.getUser(viewChannel.user);
  if (user !== undefined) {
    const response: ViewResponse = ViewResponse.parse({
      view: 'channels',
      action: viewChannel.action,
      list: user.channels,
    });
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewResponse', ws);
    return user.channels;
  }
  return [];
}

/**
 * Sends all the users back who join the channel given in input.
 * Takes View, db & ws as input.
 */
export function viewUsers(viewUsers: View, db: Query, ws: IWebSocket): string[] {
  db.loadUsersAndChannels();
  const channel = db.getChannel(viewUsers.channel);
  if (channel !== undefined) {
    const response: ViewResponse = ViewResponse.parse({
      view: 'users',
      action: viewUsers.channel,
      list: channel.users,
    });
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewResponse', ws);
    return channel.users;
  }
  return [];
}

/**
 * Sends all the friends back a user has.
 * Takes View, db & ws as input.
 */
export function viewFriends(viewFriends: View, db: Query, ws: IWebSocket): string[] {
  db.loadUsersAndChannels();
  const user = db.getUser(viewFriends.user);
  if (user !== undefined) {
    const response: ViewResponse = ViewResponse.parse({
      view: 'friends',
      action: viewFriends.action,
      list: user.friends,
    });
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewResponse', ws);
    return user.friends;
  }
  return [];
}

/**
 * Sends all the friend requests back a user has.
 * Takes View, db & ws as input.
 */
export function viewFriendRequests(viewFriendRequests: View, db: Query, ws: IWebSocket): string[] {
  db.loadUsersAndChannels();
  const user = db.getUser(viewFriendRequests.user);
  if (user !== undefined) {
    const response: ViewResponse = ViewResponse.parse({
      view: 'friend_requests',
      action: viewFriendRequests.action,
      list: user.friend_requests,
    });
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewResponse', ws);
    return user.friend_requests;
  }
  return [];
}

/**
 * Sends all the friend requests back a user has.
 * Takes View, db & ws as input.
 */
export function viewDownloads(viewDownloadsRequests: View, db: Query, ws: IWebSocket): string[] {
  db.loadUsersAndChannels();
  const channel = db.getChannel(viewDownloadsRequests.channel);
  if (channel !== undefined) {
    const response: ViewResponse = ViewResponse.parse({
      view: 'downloads',
      action: viewDownloadsRequests.channel,
      list: channel.files,
    });
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewResponse', ws);
    return channel.users;
  }
  return [];
}

/**
 * Sends all the channel invites back a user has.
 * Takes View, db & ws as input.
 */
export function viewInvites(viewInvites: View, db: Query, ws: IWebSocket): string[] {
  db.loadUsersAndChannels();
  const user = db.getUser(viewInvites.user);
  if (user !== undefined) {
    const currInvites: string[] = [];
    if (user.invites !== undefined) {
      for (const invite of user.invites) {
        currInvites.push(invite.user + ': ' + invite.channel);
      }
    }
    const response: ViewResponse = ViewResponse.parse({
      view: 'invites',
      action: viewInvites.action,
      list: currInvites,
    });
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewResponse', ws);
    return currInvites;
  }
  return [];
}

export function viewChannelsFriends(viewChannelsFriends: View, db: Query, ws: IWebSocket): string[] {
  db.loadUsersAndChannels();
  const user: User | undefined = db.getUser(viewChannelsFriends.user);
  if (user !== undefined) {
    const response: ViewResponse = ViewResponse.parse({
      view: 'channels_friends',
      action: viewChannelsFriends.action,
      list: user.channels
        .map((channel) => 'channel:' + channel)
        .concat(user.friends.map((friend) => 'friend:' + friend)),
    });
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewResponse', ws);
    return user.channels;
  }
  return [];
}
