// @author Luna Mei Baeyens
// @date 2024-02-24

import type { WebSocket } from 'ws';
import { createHelp, type Option } from './ui-utils.mjs';
import { menu } from './ui-menu.mjs';
import { channels, handleCreateChannel, viewAllChannels } from './ui-channels.mjs';
import { viewAllFriends, viewAllRequests, viewAllUsersRequest } from './ui-friends.mjs';
import { notifications } from './ui-notifications.mjs';
import { viewAllInvites } from './ui-invites.mjs';

export interface Help {
  name: string;
  description: string;
  substring: string[];
  page: number;
  action: () => void;
}

export async function help(option: string, ws: WebSocket) {
  let title = '';
  let helpOptions: Help[] = [];
  let escape: Option = { label: ' Back to menu ', action: () => menu(ws) };
  if (option === 'menu') {
    title = 'You are now in the main menu, please choose between channels, friends and notification.';
    helpOptions = [
      {
        name: ' Channels ',
        description:
          'Here you will see the channels you currently joined and you are able to see your pending invites, you can create new channels and join existing channels.',
        substring: [],
        page: 1,
        action: () => channels(ws),
      },
      {
        name: ' Friends ',
        description:
          'Here you will see your current friends and you can send private messages to them or remove them as a friend. You are also able to see your pending friend request and you can send friend requests to other users.',
        substring: [],
        page: 1,
        action: () => viewAllFriends(ws),
      },
      {
        name: ' Notifications ',
        description: 'Here you can see all your notifications and quickly go to them or remove the notification.',
        substring: [],
        page: 1,
        action: () => notifications(ws),
      },
    ];
    escape = { label: ' Back to menu ', action: () => menu(ws) };
  } else if (option === 'channels') {
    title =
      'In the channels menu you can quickly see all the channels you joined, and you can select one of the following actions:';
    helpOptions = [
      {
        name: ' Open ',
        description: 'Here you can open a specific channel and send messages to all the users in the channel',
        substring: [],
        page: 1,
        action: () => channels(ws),
      },
      {
        name: ' Create ',
        description: 'Here you can create a new channel',
        substring: [],
        page: 1,
        action: () => void handleCreateChannel(ws),
      },
      {
        name: ' Join ',
        description: 'Here you can join an existing channel',
        substring: [],
        page: 1,
        action: () => viewAllChannels(ws),
      },
      {
        name: ' Leave ',
        description: 'Here you can leave a specific channel',
        substring: [],
        page: 1,
        action: () => channels(ws),
      },
      {
        name: ' Invites ',
        description: 'Here you can see all the invites you have received to join specific channels',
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
        description: 'Here you can send a private message to a specific friend',
        substring: [],
        page: 1,
        action: () => viewAllFriends(ws),
      },
      {
        name: ' Remove ',
        description: 'Here you can remove a friend',
        substring: [],
        page: 1,
        action: () => viewAllFriends(ws),
      },
      {
        name: ' Add ',
        description: 'Here you can send a friend request to a specific user',
        substring: [],
        page: 1,
        action: () => void viewAllUsersRequest(ws),
      },
      {
        name: ' Requests ',
        description: 'Here you can view all your pending friend requests',
        substring: [],
        page: 1,
        action: () => void viewAllRequests(ws),
      },
    ];
    escape = { label: ' Back to menu ', action: () => viewAllFriends(ws) };
  }
  await createHelp(title, helpOptions, escape, ws);
}
