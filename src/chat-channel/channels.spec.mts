// @author Luna Mei Baeyens
// @date 2023-11-20

import { it, describe, expect } from 'vitest';
import { joinChannel, type ChannelInfo } from './channels.mjs';
import { Query } from '../database/queries.mjs';
import type { Channel, User } from '../database/interfaces.mjs';

describe('JoinChannel test', () => {
  const db: Query = new Query(
    './database-files/database-test/database-clients-channels-test/database-clients-channels-test.json',
    './database-files/database-test/database-messages-test-js',
  );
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
    joinChannel(channel, db);
    expect(() => {
      db.getChannel(channel.channelID) !== undefined;
    });
    if (db.getChannel(channel.channelID) !== undefined) {
      const currChannelUsers = db.getChannel(channel.channelID)!.users;
      console.log(currChannelUsers[0]);
      expect('user1').toEqual(currChannelUsers[0]);
    }
  });
});
