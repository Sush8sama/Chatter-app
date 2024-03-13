// @author Luna Mei Baeyens
// @date 2024-02-24

import type { WebSocket } from 'ws';
import { createHelp, type Option } from './ui-utils.mjs';
import { menu } from './ui-menu.mjs';

export interface Help {
  name: string;
  description: string;
}

export async function help(option: string, ws: WebSocket) {
  if (option === 'menu') {
    const title = 'Help for channels, friends and notifications';
    const helpOptions: Help[] = [
      {
        name: 'Channels',
        description:
          'Here you will see the channels you currently joined and you are able to see your pending invites, you can create new channels and join existing channels.',
      },
      {
        name: 'Friends',
        description:
          'Here you will see your current friends and you can send private messages to them or remove them as a friend. You are also able to see your pending friend request and you can send friend requests to other users.',
      },
      {
        name: 'Notifications',
        description: 'Here you can see all your notifications and quickly go to them or remove the notificatiion.',
      },
    ];
    const escape: Option = { label: ' Back to menu ', action: () => menu(ws) };
    await createHelp(title, helpOptions, escape, ws);
  }
}
