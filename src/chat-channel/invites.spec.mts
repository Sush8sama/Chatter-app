// @author Luna Mei Baeyens
// @date 2023-12-03

import { it, describe, expect, afterAll } from 'vitest';
import * as fs from 'fs';
import { Query } from '../database/queries.mjs';
import { MockIWebSocket, MockWebSocketServer } from '../protocol/__mock__/ws-mock.mjs';
import { ChatServer } from '../chat-server/chat-server.mjs';
import type { Channel, User } from '../database/interfaces.mjs';
import type { InviteInfo } from '../help-functions/type-parsing/protocol-types.mjs';
import { acceptInvite, inviteUser, removeInvite } from './invites.mjs';

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-channels-test/invites-test-mjs.json';
} else {
  file_name = './database-files/database-test/database-channels-test/invites-test-mts.json';
}

describe('Invites test', async () => {
  const db: Query = new Query(
    file_name,
    './database-files/database-test/database-clients-channels',
    './database-files/database-test/database-files-shared-js',
  );
  const ws = new MockIWebSocket('https://sdvhjbsdbhc');
  const cs = new ChatServer(new MockWebSocketServer('https://testskjhcv'));
  const user1: User = {
    user: 'user1',
    username: 'user1',
    hashed_pass: 'paswoord',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: 'today',
  };
  const user2: User = {
    user: 'user2',
    username: 'user2',
    hashed_pass: 'paswoord',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: 'today',
  };
  const channel: Channel = {
    name: 'idk',
    id: 'idk',
    users: [],
    messages: [],
    files: [],
  };
  const channel2: Channel = {
    name: 'hi',
    id: 'hi',
    users: [],
    messages: [],
    files: [],
  };
  const channel3: Channel = {
    name: 'test',
    id: 'test',
    users: [],
    messages: [],
    files: [],
  };
  db.addUser(user1);
  db.addUser(user2);
  db.addChannel(channel);
  db.addChannel(channel2);
  db.addChannel(channel3);
  await db.saveUsersAndChannels();
  it(`doesn't send an invite to another user if they don't exist`, async () => {
    db.loadUsersAndChannels();
    const invite: InviteInfo = {
      sender: user1.user,
      receiver: 'user4',
      channel: 'idk',
      action: 'invite',
    };
    await inviteUser(invite, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    if (updatedUser1 !== undefined) {
      expect(updatedUser1.invites).toEqual([]);
    }
  });

  it(`doesn't send an invite to another user if they're not friends'`, async () => {
    db.loadUsersAndChannels();
    const invite: InviteInfo = {
      sender: user1.user,
      receiver: user2.user,
      channel: 'idk',
      action: 'invite',
    };
    await inviteUser(invite, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser2 = db.getUser(user2.user);
    if (updatedUser2 !== undefined) {
      expect(updatedUser2.invites).toEqual([]);
    }
  });

  it(`doesn't send an invite if they're already in the channel'`, async () => {
    db.loadUsersAndChannels();
    user1.friends.push(user2.user);
    user2.friends.push(user1.user);
    db.updateUser(user1);
    db.updateUser(user2);
    db.joinChannel(user1.user, channel.id);
    db.joinChannel(user2.user, channel.id);
    await db.saveUsersAndChannels();
    const invite: InviteInfo = {
      sender: user1.user,
      receiver: user2.user,
      channel: channel.name,
      action: 'invite',
    };
    await inviteUser(invite, db, ws, cs);
    await db.leaveChannel(user2.user, channel.id);
    await db.saveUsersAndChannels();
    db.loadUsersAndChannels();
    const updatedUser2 = db.getUser(user2.user);
    if (updatedUser2 !== undefined) {
      expect(updatedUser2.invites).toEqual([]);
    }
  });

  it(`doesn't send an invite to another user if they already sent one`, async () => {
    db.loadUsersAndChannels();
    const invite: InviteInfo = {
      sender: user1.user,
      receiver: user2.user,
      channel: 'idk',
      action: 'invite',
    };
    await inviteUser(invite, db, ws, cs);
    await inviteUser(invite, db, ws, cs);
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined) {
      expect(updatedUser2.invites).toEqual([{ user: 'user1', channel: 'idk' }]);
      expect(updatedUser1.invites).toEqual([]);
    }
  });

  it(`doesn't accept an invite when the user does not exist`, async () => {
    db.loadUsersAndChannels();
    const invite: InviteInfo = {
      sender: user2.user,
      receiver: 'user4',
      channel: '',
      action: 'accept',
    };
    await acceptInvite(invite, db, ws, cs);
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined) {
      expect(updatedUser2.invites).toEqual([{ user: 'user1', channel: 'idk' }]);
    }
  });

  it(`doesn't accept an invite for a channel that does not exist`, async () => {
    db.loadUsersAndChannels();
    const invite: InviteInfo = {
      sender: user2.user,
      receiver: '',
      channel: 'ppppp',
      action: 'accept',
    };
    await acceptInvite(invite, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined) {
      expect(updatedUser2.invites).toEqual([{ user: 'user1', channel: 'idk' }]);
      expect(updatedUser1.invites).toEqual([]);
    }
  });

  it(`doesn't accept an invite when it was not sent`, async () => {
    db.loadUsersAndChannels();
    const invite: InviteInfo = {
      sender: user2.user,
      receiver: '',
      channel: 'hi',
      action: 'accept',
    };
    await acceptInvite(invite, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined) {
      expect(updatedUser2.invites).toEqual([{ user: 'user1', channel: 'idk' }]);
      expect(updatedUser1.invites).toEqual([]);
    }
  });

  it(`accepts an invite when the user exists and an invite has been sent`, async () => {
    db.loadUsersAndChannels();
    const invite: InviteInfo = {
      sender: user2.user,
      receiver: '',
      channel: channel.id,
      action: 'accept',
    };
    await acceptInvite(invite, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined) {
      expect(updatedUser2.channels).toEqual(['idk']);
      expect(updatedUser2.invites).toEqual([]);
      expect(updatedUser1.channels).toEqual(['idk']);
    }
  });

  it(`doesn't remove an invite for a channel that does not exist`, async () => {
    const invite: InviteInfo = {
      sender: user1.user,
      receiver: user2.user,
      channel: 'test',
      action: 'invite',
    };
    db.joinChannel(user1.user, 'test');
    await db.saveUsersAndChannels();
    db.loadUsersAndChannels();
    await inviteUser(invite, db, ws, cs);
    await db.saveUsersAndChannels();
    db.loadUsersAndChannels();
    const invite2: InviteInfo = {
      sender: user2.user,
      receiver: '',
      channel: 'ppppp',
      action: 'remove',
    };
    await removeInvite(invite2, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined) {
      expect(updatedUser2.invites).toEqual([{ user: 'user1', channel: 'test' }]);
      expect(updatedUser1.invites).toEqual([]);
    }
  });

  it(`doesn't remove an invite when it was not sent`, async () => {
    db.loadUsersAndChannels();
    const invite: InviteInfo = {
      sender: user2.user,
      receiver: '',
      channel: 'hi',
      action: 'remove',
    };
    await removeInvite(invite, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined) {
      expect(updatedUser2.invites).toEqual([{ user: 'user1', channel: 'test' }]);
      expect(updatedUser1.invites).toEqual([]);
    }
  });

  it(`removes an invite when the user exists and an invite has been sent`, async () => {
    db.loadUsersAndChannels();
    const invite: InviteInfo = {
      sender: user2.user,
      receiver: '',
      channel: 'test',
      action: 'remove',
    };
    await removeInvite(invite, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined) {
      expect(updatedUser2.channels).toEqual(['idk']);
      expect(updatedUser2.invites).toEqual([]);
    }
  });
});

afterAll(() => {
  const originalContentChannels = {
    clients: [],
    channels: [],
  };
  const filePath = file_name;
  fs.writeFileSync(filePath, JSON.stringify(originalContentChannels, null, 2));
});
