// @author Luna Mei Baeyens
// @date 2023-11-20

import { it, describe, afterEach } from 'vitest';
import { viewChannels, viewUsers } from './view-channels-users.mjs';
import { Query } from '../database/queries.mjs';
import * as fs from 'fs';
import type { Channel, User } from '../database/interfaces.mjs';
import { joinChannel, type ChannelInfo } from './channels.mjs';
import { MockIWebSocket, MockWebSocketServer } from '../protocol/__mock__/ws-mock.mjs';
import { ChatServer } from '../chat-server/chat-server.mjs';

let file_name: string;
if (__filename.endsWith('.mjs')) {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-viewTest-mjs.json';
} else {
  file_name = './database-files/database-test/database-channels-test/database-clients-channels-viewTest-mts.json';
}

describe('ViewChannel test', () => {
  const db: Query = new Query(
    file_name,
    './database-files/database-test/database-messages-test-js',
    './database-files/database-test/database-files-shared-js',
  );
  db.loadUsersAndChannels();
  const newChannel: Channel = {
    name: 'channel',
    id: 'channel',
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
  db.saveUsersAndChannels();
  const channel: ChannelInfo = { channelName: 'channel', channelID: 'channel', user: 'user1', action: 'join' };
  const ws: MockIWebSocket = new MockIWebSocket('https://test');
  const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://testsdv'));
  joinChannel(channel, db, ws, cs);
  it(`doesn't throw an error when view_channel is used`, () => {
    viewChannels(newUser.user, db, ws);
  });
  it(`doesn't throw an error when view_users is used`, () => {
    db.saveUsersAndChannels();
    viewUsers(newChannel.id, db, ws);
  });
});

afterEach(() => {
  const originalContent = {
    clients: [],
    channels: [],
  };
  const filePath = file_name;
  fs.writeFileSync(filePath, JSON.stringify(originalContent, null, 2));
});
