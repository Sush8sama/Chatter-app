// @author Luna Mei Baeyens
// @date 2023-11-24

import type { User } from '../database/interfaces.mjs';
import type { Query } from '../database/queries.mjs';
import {
  parseFileSharingObjectFromByteFormat,
  parseFileSharingStringFromByteFormat,
} from '../help-functions/file-sharing/file-sharing.mjs';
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
    const channels = user.channels.filter((channel) => channel.length <= 20 || channel.endsWith('InviteOnly'));

    const response: ViewResponse = ViewResponse.parse({
      view: 'channels',
      action: viewChannel.action,
      list: channels,
    });
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewResponse', ws);
    return channels;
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
    const channelFileIds = channel.files;
    const channelFileIdsWithNames: [string, string][] = channelFileIds
      .map((fileId) => {
        const buffer = db.getFileSync(fileId);
        const date = db.getFileCreateDate(fileId);
        let res: [string, string];
        if (buffer === undefined || date === undefined) {
          res = [fileId, ''];
        } else {
          const fileObject = parseFileSharingObjectFromByteFormat(buffer);
          const fileInfo =
            fileObject.fileName + ' - shared on ' + date.toLocaleString('en-BE') + ' by ' + fileObject.from;
          res = [fileId, fileInfo];
        }
        return res;
      })
      .filter((file) => file[1] !== '');
    const channelFileIdsWithNamesString: string[] = channelFileIdsWithNames.map((file) => {
      return JSON.stringify(file);
    });

    const response: ViewResponse = ViewResponse.parse({
      view: 'downloads',
      action: viewDownloadsRequests.channel,
      list: channelFileIdsWithNamesString,
    });
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewResponse', ws);
    return channel.files;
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
    const channels_friends = user.channels
      .map((channel) => 'channel:' + channel)
      .concat(user.friends.map((friend) => 'friend:' + friend));
    const response: ViewResponse = ViewResponse.parse({
      view: 'channels_friends',
      action: viewChannelsFriends.action,
      list: channels_friends,
    });
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewResponse', ws);
    return channels_friends;
  }
  return [];
}

export function viewAllChannels(viewAllChannels: View, db: Query, ws: IWebSocket): string[] {
  db.loadUsersAndChannels();
  const channels = db.channels;
  const currList = channels
    .filter((channel) => channel.users.indexOf(viewAllChannels.user) === -1 && channel.name.length <= 20)
    .map((channel) => channel.name);
  const response: ViewResponse = ViewResponse.parse({
    view: 'channels',
    action: 'allChannels',
    list: currList,
  });
  sendData(JSON.stringify(response), 'ViewResponse', ws);
  return currList;
}

export function viewAllUsers(viewAllUsers: View, db: Query, ws: IWebSocket): string[] {
  console.log(viewAllUsers.user);
  db.loadUsersAndChannels();
  const users = db.users;
  const currList = users
    .filter(
      (user) =>
        user.friends.indexOf(viewAllUsers.user) === -1 &&
        user.friend_requests.indexOf(viewAllUsers.user) === -1 &&
        user.user !== viewAllUsers.user,
    )
    .map((user) => user.user);
  const response: ViewResponse = ViewResponse.parse({
    view: 'allUsers',
    action: 'allUsers',
    list: currList,
  });
  sendData(JSON.stringify(response), 'ViewResponse', ws);
  return currList;
}
