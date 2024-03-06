// @author Luna Mei Baeyens
// @date 2023-11-23

import { it, describe, expect, afterAll } from 'vitest';
import { Query } from '../database/queries.mjs';
import { type ChannelInfo } from '../chat-channel/channels.mjs';
import { createChannel } from './create-channel.mjs';
import * as fs from 'fs';
import { MockIWebSocket } from '../protocol/__mock__/ws-mock.mjs';
import type { User } from '../database/interfaces.mjs';

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name =
    './database-files/database-test/database-channels-test/database-clients-channels-createChannelTest-mjs.json';
} else {
  file_name =
    './database-files/database-test/database-channels-test/database-clients-channels-createChannelTest-mts.json';
}

describe('CreateChannel test', () => {
  const db: Query = new Query(
    file_name,
    './database-files/database-test/database-messages-test-js',
    './database-files/database-test/database-files-shared-js',
  );
  db.loadUsersAndChannels();
  const testpersoon: User = {
    user: 'testpersoon',
    username: 'testpersoon',
    hashed_pass: '123',
    salt: 'salt',
    channels: [],
    friend_requests: [],
    friends: [],
    invites: [],
    last_seen: '',
  };
  const newChannel: ChannelInfo = {
    channelName: 'channel',
    channelID: 'channelID',
    user: testpersoon.user,
    action: '',
  };
  const encrChannel: ChannelInfo = {
    channelName: 'encrChannel',
    channelID: 'encrChannelID',
    user: testpersoon.user,
    action: '',
  };
  const ws: MockIWebSocket = new MockIWebSocket('https://test');
  it('adds a user and a channel to the database', async () => {
    db.loadUsersAndChannels();
    db.addUser(testpersoon);
    await db.saveUsersAndChannels();
    db.loadUsersAndChannels();
    await createChannel(newChannel, db, ws);
    await db.saveUsersAndChannels();
    expect(db.getChannel(newChannel.channelID) !== undefined).toEqual(true);
    const channel = db.getChannel(newChannel.channelID);
    if (channel !== undefined) {
      const currChannelUsers = channel.users;
      expect(['testpersoon']).toEqual(currChannelUsers);
    }
  });
  it(`doesn't creates a channel twice`, async () => {
    db.loadUsersAndChannels();
    await createChannel(newChannel, db, ws);
    await db.saveUsersAndChannels();
    expect(db.channels.length).toEqual(1);
  });
  it(`doesn't creates a channel when channelname is too long`, async () => {
    db.loadUsersAndChannels();
    newChannel.channelID = 'sdkghcvjhbzldkbhclzkjbdclkzjbdclkzbdc';
    newChannel.channelName = 'sdkghcvjhbzldkbhclzkjbdclkzjbdclkzbdc';
    await createChannel(newChannel, db, ws);
    await db.saveUsersAndChannels();
    expect(db.channels.length).toEqual(1);
  });
  it('creates an encrypted channel to the database', async () => {
    db.loadUsersAndChannels();
    await createChannel(encrChannel, db, ws, true);
    await db.saveUsersAndChannels();
    expect(db.getChannel(encrChannel.channelID)).not.toEqual(undefined);
    const channel = db.getChannel(newChannel.channelID);
    if (channel !== undefined) {
      const currChannelUsers = channel.users;
      expect(['testpersoon']).toEqual(currChannelUsers);
      const isEncrypted = channel.isEncrypted;
      expect(isEncrypted).toEqual(true);
    }
  });
});

afterAll(() => {
  const originalContent = {
    clients: [],
    channels: [],
  };
  const filePath = file_name;
  fs.writeFileSync(filePath, JSON.stringify(originalContent, null, 2));
});
