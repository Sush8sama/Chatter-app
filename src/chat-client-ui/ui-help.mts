// @author Luna Mei Baeyens
// @date 2024-02-24

import type { WebSocket } from 'ws';
import { createHelp, type Option } from './ui-utils.mjs';
import { menu } from './ui-menu.mjs';
import { channels, handleCreateChannel, handleOpenChannel, viewAllChannels } from './ui-channels.mjs';
import { viewAllFriends, viewAllRequests, viewAllUsersRequest } from './ui-friends.mjs';
import { notifications } from './ui-notifications.mjs';
import { getChannelFriend, viewAllInvites } from './ui-invites.mjs';
import { sendFileChannel, viewDownloadedFiles } from './ui-files.mjs';
import { lookup } from './ui-lookup.mjs';
import { handleViewUsers } from './ui-messages.mjs';

export interface Help {
  name: string;
  description: string;
  substring: string[];
  page: number;
  action: () => void;
}

export async function help(channelName: string, option: string, ws: WebSocket) {
  let title = '';
  let helpOptions: Help[] = [];
  let escape: Option = { label: ' Back to menu ', action: () => menu(ws) };
  if (option === 'menu') {
    const action: () => void = () => menu(ws);
    title = 'You are now in the main menu, please choose between channels, friends and notification.';
    helpOptions = [
      {
        name: ' Channels ',
        description:
          'See the channels you currently joined and your pending invites, create new channels and join existing channels.',
        substring: [],
        page: 1,
        action: () => channels(ws),
      },
      {
        name: ' Friends ',
        description:
          'See your current friends and send private messages to them or remove them as a friend. See your pending friend requests and send friend requests to other users.',
        substring: [],
        page: 1,
        action: () => viewAllFriends(ws),
      },
      {
        name: ' Notifications ',
        description: 'See all your notifications and quickly go to them or remove the notification.',
        substring: [],
        page: 1,
        action: () => notifications(ws, action),
      },
    ];
    escape = { label: ' Back to menu ', action: () => menu(ws) };
  } else if (option === 'channels') {
    title =
      'In the channels menu you can quickly see all the channels you joined, and you can select one of the following actions:';
    helpOptions = [
      {
        name: ' Open ',
        description: 'Open a specific channel and send messages to all the users in the channel',
        substring: [],
        page: 1,
        action: () => channels(ws),
      },
      {
        name: ' Create ',
        description: 'Create a new channel',
        substring: [],
        page: 1,
        action: () => void handleCreateChannel(ws),
      },
      {
        name: ' Join ',
        description: 'Join an existing channel',
        substring: [],
        page: 1,
        action: () => viewAllChannels(ws),
      },
      {
        name: ' Leave ',
        description: 'Leave a specific channel',
        substring: [],
        page: 1,
        action: () => channels(ws),
      },
      {
        name: ' Invites ',
        description: 'See all the invites you have received to join specific channels',
        substring: [],
        page: 1,
        action: () => viewAllInvites(ws),
      },
    ];
    escape = { label: ' Back to menu ', action: () => channels(ws) };
  } else if (option === 'friends') {
    title =
      'In the friends menu you can quickly see all your current friends, and you can select one of the following actions:';
    helpOptions = [
      {
        name: ' Send message ',
        description: 'Send a private message to a specific friend',
        substring: [],
        page: 1,
        action: () => viewAllFriends(ws),
      },
      {
        name: ' Remove ',
        description: 'Remove a friend',
        substring: [],
        page: 1,
        action: () => viewAllFriends(ws),
      },
      {
        name: ' Add ',
        description: 'Send a friend request to a specific user',
        substring: [],
        page: 1,
        action: () => void viewAllUsersRequest(ws),
      },
      {
        name: ' Requests ',
        description: 'View all your pending friend requests',
        substring: [],
        page: 1,
        action: () => void viewAllRequests(ws),
      },
    ];
    escape = { label: ' Back to menu ', action: () => viewAllFriends(ws) };
  } else if (option === 'channelOptions' || option === 'privateChannelOptions') {
    const action: () => void = () => void handleOpenChannel(channelName, ws);
    title = 'In the channel options you can find all the extra actions you can perform in a channel:';
    helpOptions = [
      {
        name: ' Send file ',
        description:
          'Send files (that contain only basic ASCII characters) in a channel and everyone can download that file afterwards.',
        substring: [],
        page: 1,
        action: () => void sendFileChannel(channelName, ws),
      },
      {
        name: ' Download file ',
        description: 'See all the files that have been sent in this channel and download them.',
        substring: [],
        page: 1,
        action: () => viewDownloadedFiles(channelName, ws),
      },
      {
        name: ' Lookup ',
        description: 'Look up certain messages sent in this channel using a time (and date).',
        substring: [],
        page: 1,
        action: () => void lookup(channelName, ws, false),
      },
    ];

    if (option === 'channelOptions') {
      helpOptions.push({
        name: ' View users ',
        description: 'See all the users that have joined this channel',
        substring: [],
        page: 1,
        action: () => handleViewUsers(channelName, ws),
      });
      helpOptions.push({
        name: ' Invite ',
        description: 'Invite friends to this channel',
        substring: [],
        page: 1,
        action: () => getChannelFriend(channelName, ws),
      });
    }
    helpOptions.push({
      name: ' Notifications ',
      description: 'See all your notifications and quickly go to them or remove the notification.',
      substring: [],
      page: 1,
      action: () => notifications(ws, action),
    });
    escape = { label: ' Back to menu ', action: () => handleOpenChannel(channelName, ws) };
  }
  await createHelp(title, helpOptions, escape, ws);
}
