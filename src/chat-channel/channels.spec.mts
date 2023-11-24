// @author Luna Mei Baeyens
// @date 2023-11-20

import { it, describe, expect, afterAll } from 'vitest';
import { joinChannel, type ChannelInfo, leaveChannel } from './channels.mjs';
import { Query } from '../database/queries.mjs';
import type { Channel, User } from '../database/interfaces.mjs';
import * as fs from 'fs';
import { MockIWebSocket } from '../protocol/__mock__/ws-mock.mjs';

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-test-mjs.json';
} else {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-test-mts.json';
}

describe('JoinChannel test', () => {
  const db: Query = new Query(file_name, './database-files/database-test/database-messages-test-js');
  db.loadUsersAndChannels();
  const newChannel: Channel = {
    name: 'channel',
    id: 'channelID',
    users: [],
    messages: [],
    files: [],
  };
  const newUser: User = {
    user: 'user1',
    hashed_pass: 'paswoord',
    channels: [],
    last_seen: 'today',
    self_destruct: 'never',
  };
  db.addUser(newUser);
  db.addChannel(newChannel);

  it('adds a user and a channel to the database', () => {
    const channel: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user1', action: 'join' };
    const ws: MockIWebSocket = new MockIWebSocket('https://test');
    joinChannel(channel, db, ws);
    expect(db.getChannel(channel.channelID) !== undefined);
    if (db.getChannel(channel.channelID) !== undefined) {
      const currChannelUsers = db.getChannel(channel.channelID)!.users;
      expect(['user1']).toEqual(currChannelUsers);
    }
    expect(db.getUser(newUser.user) !== undefined);
    if (db.getUser(newUser.user) !== undefined) {
      const currUserChannels = db.getUser(newUser.user)!.channels;
      expect(['channelID']).toEqual(currUserChannels);
    }
  });
  const secondUser: User = {
    user: 'user2',
    hashed_pass: 'paswoord',
    channels: [],
    last_seen: 'today',
    self_destruct: 'never',
  };
  it('adds a second user to the same channel', () => {
    db.addUser(secondUser);
    db.saveUsersAndChannels();
    db.loadUsersAndChannels();
    const channel: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user2', action: 'join' };
    const ws: MockIWebSocket = new MockIWebSocket('https://test');
    joinChannel(channel, db, ws);
    expect(db.getChannel(channel.channelID) !== undefined);
    if (db.getChannel(channel.channelID) !== undefined) {
      const currChannelUsers = db.getChannel(channel.channelID)!.users;
      expect(['user1', 'user2']).toEqual(currChannelUsers);
    }
    expect(db.getUser(secondUser.user) !== undefined);
    if (db.getUser(secondUser.user) !== undefined) {
      const currUserChannels = db.getUser(secondUser.user)!.channels;
      expect(['channelID']).toEqual(currUserChannels);
    }
  });
  db.saveUsersAndChannels();
});

describe('LeaveChannel test', () => {
  const db: Query = new Query(file_name, './database-files/database-test/database-messages-test-js');
  db.loadUsersAndChannels();
  it('removes the first user from the channel', () => {
    const channel: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user1', action: 'leave' };
    leaveChannel(channel, db);
    expect(db.getChannel(channel.channelID) !== undefined);
    if (db.getChannel(channel.channelID) !== undefined) {
      const currChannelUsers = db.getChannel(channel.channelID)!.users;
      expect(['user2']).toEqual(currChannelUsers);
    }
    expect(db.getUser('user1') !== undefined);
    if (db.getUser('user1') !== undefined) {
      const currUserChannels = db.getUser('user1')!.channels;
      expect([]).toEqual(currUserChannels);
    }
  });
  db.saveUsersAndChannels();
});

afterAll(() => {
  const originalContent = {
    clients: [],
    channels: [],
  };

  const filePath = file_name;
  fs.writeFileSync(filePath, JSON.stringify(originalContent, null, 2));
});
