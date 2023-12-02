// @author Luna Mei Baeyens
// @date 2023-11-24

import type { User } from '../database/interfaces.mjs';
import type { Query } from '../database/queries.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import {
  ViewChannelResponse,
  type ViewChannel,
  ViewUsersResponse,
  ViewFriendsResponse,
  ViewFriendRequestResponse,
} from '../help-functions/type-parsing/protocol-types.mjs';
import type { IWebSocket } from '../protocol/ws-interface.mjs';

/**
 * Sends all the channels back a user joined.
 * Takes ViewChannel, db & ws as input.
 */
export function viewChannels(viewChannel: ViewChannel, db: Query, ws: IWebSocket): string[] {
  db.loadUsersAndChannels();
  const user: User | undefined = db.getUser(viewChannel);
  if (user !== undefined) {
    const response: ViewChannelResponse = ViewChannelResponse.parse(user.channels);
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewChannelResponse', ws);
    return user.channels;
  }
  return [];
}

/**
 * Sends all the users back who join the channel given in input.
 * Takes ViewChannel, db & ws as input.
 */
export function viewUsers(viewChannel: ViewChannel, db: Query, ws: IWebSocket): string[] {
  db.loadUsersAndChannels();
  const channel = db.getChannel(viewChannel);
  if (channel !== undefined) {
    const response: ViewUsersResponse = ViewUsersResponse.parse(channel.users);
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewUsersResponse', ws);
    return channel.users;
  }
  return [];
}

/**
 * Sends all the friends back a user has.
 * Takes username, db & ws as input.
 */
export function viewFriends(request: string, db: Query, ws: IWebSocket): string[] {
  db.loadUsersAndChannels();
  const user = db.getUser(request);
  if (user !== undefined) {
    const response: ViewFriendsResponse = ViewFriendsResponse.parse(user.friends);
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewFriendsResponse', ws);
    return user.friends;
  }
  return [];
}

/**
 * Sends all the friend requests back a user has.
 * Takes username, db & ws as input.
 */
export function viewFriendRequests(request: string, db: Query, ws: IWebSocket): string[] {
  db.loadUsersAndChannels();
  const user = db.getUser(request);
  if (user !== undefined) {
    const response: ViewFriendRequestResponse = ViewFriendRequestResponse.parse(user.friend_requests);
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewFriendRequestResponse', ws);
    return user.friend_requests;
  }
  return [];
}
