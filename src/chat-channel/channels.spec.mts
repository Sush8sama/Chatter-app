// @author Luna Mei Baeyens
// @date 2023-11-20

import { it, describe, expect, afterEach, afterAll } from 'vitest';
import { joinChannel, type ChannelInfo, leaveChannel, openChannel, closeChannel } from './channels.mjs';
import { Query } from '../database/queries.mjs';
import type { Channel, Message, User } from '../database/interfaces.mjs';
import * as fs from 'fs';
import { MockIWebSocket, MockWebSocketServer } from '../protocol/__mock__/ws-mock.mjs';
import { ChatServer } from '../chat-server/chat-server.mjs';

let file_name_join: string;
if (__filename.endsWith('.mjs')) {
  file_name_join = './database-files/database-test/database-channels-test/database-clients-channels-joinTest-mjs.json';
} else {
  file_name_join = './database-files/database-test/database-channels-test/database-clients-channels-joinTest-mts.json';
}
let file_name_open: string;
if (__filename.endsWith('.mjs')) {
  file_name_open = './database-files/database-test/database-channels-test/database-clients-channels-leaveTest-mjs.json';
} else {
  file_name_open = './database-files/database-test/database-channels-test/database-clients-channels-leaveTest-mts.json';
}

describe('JoinChannel test', () => {
  const db: Query = new Query(
    file_name_join,
    './database-files/database-test/database-clients-channels',
    './database-files/database-test/database-files-shared-js',
  );
  it('adds a user and a channel to the database', () => {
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
    db.saveUsersAndChannels();
    const channel: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user1', action: 'join' };
    const ws: MockIWebSocket = new MockIWebSocket('https://test');
    const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://qhdfgjhskdbv'));
    joinChannel(channel, db, ws, cs);
    expect(db.getChannel(channel.channelID) !== undefined).toEqual(true);
    if (db.getChannel(channel.channelID) !== undefined) {
      const currChannelUsers = db.getChannel(channel.channelID)!.users;
      expect(['user1']).toEqual(currChannelUsers);
    }
    expect(db.getUser(newUser.user) !== undefined);
    if (db.getUser(newUser.user) !== undefined) {
      const currUserChannels = db.getUser(newUser.user)!.channels;
      expect(['channelID']).toEqual(currUserChannels);
    }
    db.saveUsersAndChannels();
  });
  it(`doesn't add a user twice`, () => {
    db.loadUsersAndChannels();
    const channel: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user1', action: 'join' };
    const ws: MockIWebSocket = new MockIWebSocket('https://tesdft');
    const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://qhddffgjhskdbv'));
    joinChannel(channel, db, ws, cs);
  });
  it('adds a second user to the same channel', () => {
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
    const secondUser: User = {
      user: 'user2',
      hashed_pass: 'paswoord',
      channels: [],
      last_seen: 'today',
      self_destruct: 'never',
    };
    db.addUser(newUser);
    db.addUser(secondUser);
    db.addChannel(newChannel);
    db.saveUsersAndChannels();
    const ws: MockIWebSocket = new MockIWebSocket('https://test');
    const channel: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user1', action: 'join' };
    const channel2: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user2', action: 'join' };
    const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://shdgvc'));
    joinChannel(channel, db, ws, cs);
    joinChannel(channel2, db, ws, cs);
    expect(db.getChannel(channel.channelID) !== undefined).toEqual(true);
    if (db.getChannel(channel.channelID) !== undefined) {
      const currChannelUsers = db.getChannel(channel.channelID)!.users;
      expect(['user1', 'user2']).toEqual(currChannelUsers);
    }
    expect(db.getUser(secondUser.user) !== undefined).toEqual(true);
    if (db.getUser(secondUser.user) !== undefined) {
      const currUserChannels = db.getUser(secondUser.user)!.channels;
      expect(['channelID']).toEqual(currUserChannels);
    }
  });
  db.saveUsersAndChannels();
});

describe('LeaveChannel test', () => {
  const db: Query = new Query(
    file_name_join,
    './database-files/database-test/database-clients-channels',
    './database-files/database-test/database-files-shared-js',
  );
  it('removes user1 from the channel', () => {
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
    db.saveUsersAndChannels();
    const channel: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user1', action: 'join' };
    const ws: MockIWebSocket = new MockIWebSocket('https://test');
    const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://dsxfcgh'));
    joinChannel(channel, db, ws, cs);
    const channel2: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user1', action: 'leave' };
    leaveChannel(channel2, db, ws, cs);
    expect(db.getChannel(channel.channelID) !== undefined).toEqual(true);
    if (db.getChannel(channel.channelID) !== undefined) {
      const currChannelUsers = db.getChannel(channel.channelID)!.users;
      expect([]).toEqual(currChannelUsers);
    }
    expect(db.getUser('user1') !== undefined).toEqual(true);
    if (db.getUser('user1') !== undefined) {
      const currUserChannels = db.getUser('user1')!.channels;
      expect(currUserChannels).toEqual([]);
    }
    leaveChannel(channel2, db, ws, cs);
    const channel3: ChannelInfo = { channelName: 'channel2', channelID: 'channel2ID', user: 'user1', action: 'leave' };
    leaveChannel(channel3, db, ws, cs);
  });
  db.saveUsersAndChannels();
});

describe('OpenChannel Test', () => {
  const db: Query = new Query(
    file_name_open,
    './database-files/database-test/database-channels-test/messages',
    './database-files/database-test/database-files-shared-js',
  );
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
  const newUser2: User = {
    user: 'user2',
    hashed_pass: 'paswoord',
    channels: [],
    last_seen: 'today',
    self_destruct: 'never',
  };
  const newMessge: Message = {
    M_id: 'message1',
    time: 'now',
    sender: newUser.user,
    msg: 'msg',
    channel: newChannel.id,
  };
  const newPMessage: Message = {
    M_id: 'message1',
    time: 'now',
    sender: newUser.user,
    msg: 'msg',
    to: newUser.user,
    channel: newChannel.id,
  };
  db.addUser(newUser);
  db.addChannel(newChannel);
  db.saveUsersAndChannels();
  const ws: MockIWebSocket = new MockIWebSocket('https://gfchvjbjn');
  const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://ddxtcfvghjbkn'));
  db.joinChannel(newUser.user, newChannel.id);
  db.addMessage(newMessge);
  db.addMessage(newPMessage);
  db.storeAllMessages();
  it(`doesn't throw an error when open channel is used`, () => {
    db.saveUsersAndChannels();
    const channel2: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user1', action: 'open' };
    const channel3: ChannelInfo = {
      channelName: 'channel',
      channelID: 'channelID',
      user: newUser2.user,
      action: 'open',
    };
    const channel4: ChannelInfo = {
      channelName: 'channel2',
      channelID: 'channel2ID',
      user: 'user1',
      action: 'open',
    };
    db.saveUsersAndChannels();
    console.log(db.channels);
    expect(openChannel(channel2, db, ws, cs)).toEqual(true);
    expect(openChannel(channel3, db, ws, cs)).toEqual(false);
    expect(openChannel(channel4, db, ws, cs)).toEqual(false);
    db.removeMessage(newPMessage.M_id, newChannel.id);
    db.removeMessage(newMessge.M_id, newChannel.id);
  });
});

describe('CloseChannel Test', () => {
  const db: Query = new Query(
    file_name_open,
    './database-files/database-test/database-clients-channels',
    './database-files/database-test/database-files-shared-js',
  );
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
  const newUser2: User = {
    user: 'user2',
    hashed_pass: 'paswoord',
    channels: [],
    last_seen: 'today',
    self_destruct: 'never',
  };
  db.addUser(newUser);
  db.addChannel(newChannel);
  db.saveUsersAndChannels();
  const channel: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user1', action: 'join' };
  const ws: MockIWebSocket = new MockIWebSocket('https://gfchvbjn');
  const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://ddxtcfghjbkn'));
  joinChannel(channel, db, ws, cs);
  it(`doesn't throw an error when user opens channel is used`, () => {
    db.saveUsersAndChannels();
    const channel2: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user1', action: 'open' };
    const channel3: ChannelInfo = {
      channelName: 'channel',
      channelID: 'channelID',
      user: newUser2.user,
      action: 'open',
    };
    const channel4: ChannelInfo = {
      channelName: 'channel2',
      channelID: 'channel2ID',
      user: 'user1',
      action: 'open',
    };
    expect(closeChannel(channel2, db, ws)).toEqual(true);
    expect(closeChannel(channel3, db, ws)).toEqual(false);
    expect(closeChannel(channel4, db, ws)).toEqual(false);
  });
});

afterEach(() => {
  const originalContentChannels = {
    clients: [],
    channels: [],
  };
  const filePath_join = file_name_join;
  const filePath_open = file_name_open;
  fs.writeFileSync(filePath_join, JSON.stringify(originalContentChannels, null, 2));
  fs.writeFileSync(filePath_open, JSON.stringify(originalContentChannels, null, 2));
});

afterAll(() => {
  if (fs.existsSync('./database-files/database-test/database-channels-test/messages/channelID.json')) {
    fs.unlinkSync('./database-files/database-test/database-channels-test/messages/channelID.json');
  }
});
