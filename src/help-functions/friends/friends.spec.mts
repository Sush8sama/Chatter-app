// @author Luna Mei Baeyens
// @date 2023-12-02

import { it, describe, expect, afterAll } from 'vitest';
import { Query } from '../../database/queries.mjs';
import type { User } from '../../database/interfaces.mjs';
import { FriendInfo } from '../type-parsing/protocol-types.mjs';
import { acceptFriend, addFriend, removeFriend, removeRequest } from './friends.mjs';
import { MockIWebSocket, MockWebSocketServer } from '../../protocol/__mock__/ws-mock.mjs';
import { ChatServer } from '../../chat-server/chat-server.mjs';
import * as fs from 'fs';

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-friends-test/friends-mjs.json';
} else {
  file_name = './database-files/database-test/database-friends-test/friends-mts.json';
}

describe('Friends test', async () => {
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
  const user3: User = {
    user: 'user3',
    username: 'user3',
    hashed_pass: 'paswoord',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: 'today',
  };
  db.addUser(user1);
  db.addUser(user2);
  db.addUser(user3);
  await db.saveUsersAndChannels();
  it(`doesn't send a friend request to another user if they don't exist`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user1.user,
      receiver: 'user4',
      action: 'add',
    };
    await addFriend(friendRequest, db, ws, cs);
    await db.saveUsersAndChannels();
    expect(user1.friend_requests).toEqual([]);
  });

  it(`Sends a friend request to another user if they exist`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user1.user,
      receiver: user2.user,
      action: 'add',
    };
    await addFriend(friendRequest, db, ws, cs);
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined) {
      expect(updatedUser2.friend_requests).toEqual(['user1']);
      expect(updatedUser1.friend_requests).toEqual([]);
    }
  });

  it(`doesn't send a friend request to another user if they already sent one`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user2.user,
      receiver: user1.user,
      action: 'add',
    };
    await addFriend(friendRequest, db, ws, cs);
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined) {
      expect(updatedUser2.friend_requests).toEqual(['user1']);
      expect(updatedUser1.friend_requests).toEqual([]);
    }
  });

  it(`doesn't send a friend request twice to same user`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user1.user,
      receiver: user2.user,
      action: 'add',
    };
    await addFriend(friendRequest, db, ws, cs);
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined) {
      expect(updatedUser2.friend_requests).toEqual(['user1']);
      expect(updatedUser1.friend_requests).toEqual([]);
    }
  });

  it(`doesn't send a friend request to themself`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user1.user,
      receiver: user1.user,
      action: 'add',
    };
    await addFriend(friendRequest, db, ws, cs);
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined) {
      expect(updatedUser2.friend_requests).toEqual(['user1']);
      expect(updatedUser1.friend_requests).toEqual([]);
    }
  });

  it(`doesn't accept a friend request when the user does not exist`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user1.user,
      receiver: 'user4',
      action: 'accept',
    };
    await acceptFriend(friendRequest, db, ws, cs);
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    const updatedUser3 = db.getUser(user3.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined && updatedUser3 !== undefined) {
      expect(updatedUser2.friend_requests).toEqual(['user1']);
      expect(updatedUser1.friends).toEqual([]);
      expect(updatedUser1.friend_requests).toEqual([]);
      expect(updatedUser3.friends).toEqual([]);
      expect(updatedUser3.friend_requests).toEqual([]);
    }
  });

  it(`doesn't accept a friend request when it was not sent`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user1.user,
      receiver: user3.user,
      action: 'accept',
    };
    await acceptFriend(friendRequest, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    const updatedUser3 = db.getUser(user3.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined && updatedUser3 !== undefined) {
      expect(updatedUser2.friend_requests).toEqual(['user1']);
      expect(updatedUser1.friends).toEqual([]);
      expect(updatedUser1.friend_requests).toEqual([]);
      expect(updatedUser3.friends).toEqual([]);
      expect(updatedUser3.friend_requests).toEqual([]);
    }
  });

  it(`accepts a friend request when the user exists and a friend request has been sent`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user2.user,
      receiver: user1.user,
      action: 'accept',
    };
    await acceptFriend(friendRequest, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    const updatedUser3 = db.getUser(user3.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined && updatedUser3 !== undefined) {
      expect(updatedUser2.friends).toEqual(['user1']);
      expect(updatedUser2.friend_requests).toEqual([]);
      expect(updatedUser1.friends).toEqual(['user2']);
      expect(updatedUser1.friend_requests).toEqual([]);
      expect(updatedUser3.friends).toEqual([]);
      expect(updatedUser3.friend_requests).toEqual([]);
    }
  });

  it(`doesn't send a new friend request when they are already friends`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user2.user,
      receiver: user1.user,
      action: 'add',
    };
    await addFriend(friendRequest, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    const updatedUser3 = db.getUser(user3.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined && updatedUser3 !== undefined) {
      expect(updatedUser2.friends).toEqual(['user1']);
      expect(updatedUser2.friend_requests).toEqual([]);
      expect(updatedUser1.friends).toEqual(['user2']);
      expect(updatedUser1.friend_requests).toEqual([]);
      expect(updatedUser3.friends).toEqual([]);
      expect(updatedUser3.friend_requests).toEqual([]);
    }
  });

  it(`doesn't remove a friend when user does not exist`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user1.user,
      receiver: 'user4',
      action: 'remove',
    };
    await removeFriend(friendRequest, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    const updatedUser3 = db.getUser(user3.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined && updatedUser3 !== undefined) {
      expect(updatedUser2.friends).toEqual(['user1']);
      expect(updatedUser2.friend_requests).toEqual([]);
      expect(updatedUser1.friends).toEqual(['user2']);
      expect(updatedUser1.friend_requests).toEqual([]);
      expect(updatedUser3.friends).toEqual([]);
      expect(updatedUser3.friend_requests).toEqual([]);
    }
  });

  it(`doesn't remove a friend when they were not friends in the first place`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user1.user,
      receiver: user3.user,
      action: 'remove',
    };
    await removeFriend(friendRequest, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    const updatedUser3 = db.getUser(user3.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined && updatedUser3 !== undefined) {
      expect(updatedUser2.friends).toEqual(['user1']);
      expect(updatedUser2.friend_requests).toEqual([]);
      expect(updatedUser1.friends).toEqual(['user2']);
      expect(updatedUser1.friend_requests).toEqual([]);
      expect(updatedUser3.friends).toEqual([]);
      expect(updatedUser3.friend_requests).toEqual([]);
    }
  });

  it(`removes a friend when when they both exist and are friends`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user1.user,
      receiver: user2.user,
      action: 'remove',
    };
    await removeFriend(friendRequest, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    const updatedUser3 = db.getUser(user3.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined && updatedUser3 !== undefined) {
      expect(updatedUser2.friends).toEqual([]);
      expect(updatedUser2.friend_requests).toEqual([]);
      expect(updatedUser1.friends).toEqual([]);
      expect(updatedUser1.friend_requests).toEqual([]);
      expect(updatedUser3.friends).toEqual([]);
      expect(updatedUser3.friend_requests).toEqual([]);
    }
  });

  it(`doesn't remove a friend request when user does not exist`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user1.user,
      receiver: 'user4',
      action: 'remove_request',
    };
    await removeRequest(friendRequest, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    const updatedUser3 = db.getUser(user3.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined && updatedUser3 !== undefined) {
      expect(updatedUser2.friends).toEqual([]);
      expect(updatedUser2.friend_requests).toEqual([]);
      expect(updatedUser1.friends).toEqual([]);
      expect(updatedUser1.friend_requests).toEqual([]);
      expect(updatedUser3.friends).toEqual([]);
      expect(updatedUser3.friend_requests).toEqual([]);
    }
  });

  it(`doesn't remove a friend request when there is no friend request`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user1.user,
      receiver: user3.user,
      action: 'remove_request',
    };
    await removeRequest(friendRequest, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    const updatedUser3 = db.getUser(user3.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined && updatedUser3 !== undefined) {
      expect(updatedUser2.friends).toEqual([]);
      expect(updatedUser2.friend_requests).toEqual([]);
      expect(updatedUser1.friends).toEqual([]);
      expect(updatedUser1.friend_requests).toEqual([]);
      expect(updatedUser3.friends).toEqual([]);
      expect(updatedUser3.friend_requests).toEqual([]);
    }
  });

  it(`removes a friend request when when they both exist and a request has been sent`, async () => {
    db.loadUsersAndChannels();
    const friendRequest: FriendInfo = {
      sender: user1.user,
      receiver: user3.user,
      action: 'add',
    };
    await addFriend(friendRequest, db, ws, cs);
    await db.saveUsersAndChannels();

    const friendRequest2: FriendInfo = {
      sender: user3.user,
      receiver: user1.user,
      action: 'remove_request',
    };
    await removeRequest(friendRequest2, db, ws, cs);
    await db.saveUsersAndChannels();
    const updatedUser1 = db.getUser(user1.user);
    const updatedUser2 = db.getUser(user2.user);
    const updatedUser3 = db.getUser(user3.user);
    if (updatedUser2 !== undefined && updatedUser1 !== undefined && updatedUser3 !== undefined) {
      expect(updatedUser2.friends).toEqual([]);
      expect(updatedUser2.friend_requests).toEqual([]);
      expect(updatedUser1.friends).toEqual([]);
      expect(updatedUser1.friend_requests).toEqual([]);
      expect(updatedUser3.friends).toEqual([]);
      expect(updatedUser3.friend_requests).toEqual([]);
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
