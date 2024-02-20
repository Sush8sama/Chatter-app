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
      viewType: 'channels',
      list: user.channels,
      message: correctString(
        user.channels,
        `You have not joined any channels.`,
        `You have joined the following channels:`,
      ),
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
export function viewUsers(viewChannel: View, db: Query, ws: IWebSocket): string[] {
  db.loadUsersAndChannels();
  const channel = db.getChannel(viewChannel.channel);
  if (channel !== undefined) {
    const response: ViewResponse = ViewResponse.parse({
      viewType: 'users',
      list: channel.users,
      message: `This channel has the following users:`,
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
      viewType: 'friends',
      list: user.friends,
      message: correctString(user.friends, `You have no friends.`, `You are friends with the following users:`),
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
      viewType: 'friend_requests',
      list: user.friend_requests,
      message: correctString(
        user.friend_requests,
        `You have no friend requests.`,
        `You have the following friend requests:`,
      ),
    });
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewResponse', ws);
    return user.friend_requests;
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
      viewType: 'invites',
      list: currInvites,
      message: correctString(currInvites, `You have no invites.`, `You have the following invites:`),
    });
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewResponse', ws);
    return currInvites;
  }
  return [];
}

/**
 * Help function to return correct string if list is empty or full
 */
function correctString(list: string[], empty: string, full: string): string {
  if (list.length === 0) return empty + `\n`;
  else {
    full += `\n`;
    for (const item of list) {
      full += ` - ` + item + `\n`;
    }
    return full;
  }
}
