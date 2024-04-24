// @author Luna Mei Baeyens
// @date 2023-11-20

import { it, describe, expect, afterAll } from 'vitest';
import { joinChannel, type ChannelInfo, leaveChannel, openChannel, closeChannel, createChannel } from './channels.mjs';
import { Query } from '../database/queries.mjs';
import type { Channel, Message, User } from '../database/interfaces.mjs';
import * as fs from 'fs';
import { MockIWebSocket, MockWebSocketServer } from '../protocol/__mock__/ws-mock.mjs';
import { ChatServer } from '../chat-server/chat-server.mjs';
import { createSeparateFiles, createTestDb, deleteTestDb, mkdirAdv } from '../database/db-helper.mjs';
import { encryptData, generateKeyPair } from '../help-functions/crypto/asymmetric-encryption.mjs';
import { calculateHash } from '../database/index.mjs';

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

describe('JoinChannel test', () => {
  const db: Query = new Query(
    file_name_join,
    './database-files/database-test/database-clients-channels',
    './database-files/database-test/database-files-shared-js',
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
    username: 'user1',
    hashed_pass: 'paswoord',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: 'today',
  };
  it('adds a user and a channel to the database', async () => {
    db.loadUsersAndChannels();
    db.addUser(newUser);
    db.addChannel(newChannel);
    await db.saveUsersAndChannels();
    const channel: ChannelInfo = {
      channelName: newChannel.name,
      channelID: newChannel.id,
      user: newUser.user,
      action: 'join',
    };
    const ws: MockIWebSocket = new MockIWebSocket('https://test');
    const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://qhdfgjhskdbv'));
    await joinChannel(channel, db, ws, cs);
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
    await db.saveUsersAndChannels();
  });
  it(`doesn't add a user twice`, async () => {
    db.loadUsersAndChannels();
    const channel: ChannelInfo = {
      channelName: newChannel.name,
      channelID: newChannel.id,
      user: newUser.user,
      action: 'join',
    };
    const ws: MockIWebSocket = new MockIWebSocket('https://tesdft');
    const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://qhddffgjhskdbv'));
    await joinChannel(channel, db, ws, cs);
    const channelTest = db.channels[0];
    if (channelTest !== undefined) {
      expect(channelTest.users.length).toEqual(1);
    }
  });
  it('adds a second user to the same channel', async () => {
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
      username: 'user1',
      hashed_pass: 'paswoord',
      salt: 'salt',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: 'today',
    };
    const secondUser: User = {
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
    db.addUser(newUser);
    db.addUser(secondUser);
    db.addChannel(newChannel);
    await db.saveUsersAndChannels();
    const ws: MockIWebSocket = new MockIWebSocket('https://test');
    const channel: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user1', action: 'join' };
    const channel2: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user2', action: 'join' };
    const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://shdgvc'));
    await joinChannel(channel, db, ws, cs);
    await joinChannel(channel2, db, ws, cs);
    await db.saveUsersAndChannels();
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
  it('adds users to an encrypted channel', async () => {
    const encrChannel: Channel = {
      name: 'encrchannel',
      id: 'encrchannelID',
      users: [],
      messages: [],
      files: [],
      isEncrypted: true,
    };

    const firstUser: User = {
      user: 'encruser1',
      username: 'encruser1',
      hashed_pass: 'paswoord',
      salt: 'salt',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: 'today',
    };
    const secondUser: User = {
      user: 'encruser2',
      username: 'encruser2',
      hashed_pass: 'paswoord',
      salt: 'salt',
      channels: [],
      friends: [],
      friend_requests: [],
      invites: [],
      last_seen: 'today',
    };

    const user1Keys = generateKeyPair();
    const user2Keys = generateKeyPair();

    db.addUser(firstUser);
    db.addUser(secondUser);
    db.addKey(firstUser.user, user1Keys.publicKey, 'public');
    db.addKey(secondUser.user, user2Keys.publicKey, 'public');
    db.addChannel(encrChannel);
    await db.saveUsersAndChannels();

    const ws: MockIWebSocket = new MockIWebSocket('https://test');
    const channel: ChannelInfo = {
      channelName: 'encrchannel',
      channelID: 'encrchannelID',
      user: 'encruser1',
      action: 'join',
    };
    const channel2: ChannelInfo = {
      channelName: 'encrchannel',
      channelID: 'encrchannelID',
      user: 'encruser2',
      action: 'join',
    };
    const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://yfjcjc'));
    await joinChannel(channel, db, ws, cs);
    await joinChannel(channel2, db, ws, cs);
    await db.saveUsersAndChannels();
    expect(db.getChannel(channel.channelID) !== undefined).toEqual(true);
    if (db.getChannel(channel.channelID) !== undefined) {
      const currChannelUsers = db.getChannel(channel.channelID)!.users;
      expect(['encruser1', 'encruser2']).toEqual(currChannelUsers);
    }
    expect(db.getUser(secondUser.user) !== undefined).toEqual(true);
    if (db.getUser(secondUser.user) !== undefined) {
      const currUserChannels = db.getUser(secondUser.user)!.channels;
      expect(['encrchannelID']).toEqual(currUserChannels);
    }
  });
});

describe('LeaveChannel test', async () => {
  const db: Query = new Query(
    file_name_join,
    './database-files/database-test/database-clients-channels',
    './database-files/database-test/database-files-shared-js',
  );
  it('removes user1 from the channel', async () => {
    const newChannel: Channel = {
      name: 'channel',
      id: 'channelID',
      users: [],
      messages: [],
      files: [],
    };
    db.loadUsersAndChannels();
    const ws: MockIWebSocket = new MockIWebSocket('https://test');
    const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://dsxfcgh'));
    const channel2: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user1', action: 'leave' };
    await leaveChannel(channel2, db, ws, cs);
    expect(db.getChannel(newChannel.id) !== undefined).toEqual(true);
    const currChannel = db.getChannel(newChannel.id);
    if (currChannel !== undefined) {
      const currChannelUsers = currChannel.users;
      expect(['user2']).toEqual(currChannelUsers);
    }
    expect(db.getUser('user1') !== undefined).toEqual(true);
    const currUser = db.getUser('user1');
    if (currUser !== undefined) {
      const currUserChannels = currUser.channels;
      expect(currUserChannels).toEqual([]);
    }
    await leaveChannel(channel2, db, ws, cs);
    const channel3: ChannelInfo = { channelName: 'channel2', channelID: 'channel2ID', user: 'user1', action: 'leave' };
    await leaveChannel(channel3, db, ws, cs);
  });
  await db.saveUsersAndChannels();
});

describe('OpenChannel Test', async () => {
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
    username: 'user1',
    hashed_pass: 'paswoord',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: 'today',
  };
  const newUser2: User = {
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
  const newMessge: Message = {
    M_id: calculateHash('now'),
    time: 'now',
    sender: newUser.user,
    msg: 'msg',
    channel: newChannel.id,
  };
  const newPMessage: Message = {
    M_id: calculateHash('nowq'),
    time: 'nowq',
    sender: newUser.user,
    msg: 'msg',
    to: newUser.user,
    channel: newChannel.id,
  };
  db.addUser(newUser);
  db.addChannel(newChannel);
  await db.saveUsersAndChannels();
  const ws: MockIWebSocket = new MockIWebSocket('https://gfchvjbjn');
  const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://ddxtcfvghjbkn'));
  db.joinChannel(newUser.user, newChannel.id);
  await db.addMessage(newMessge);
  await db.addMessage(newPMessage);
  await db.storeAllMessages();
  it(`doesn't throw an error when open channel is used`, async () => {
    await db.saveUsersAndChannels();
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
    await db.saveUsersAndChannels();
    expect(await openChannel(channel2, db, ws, cs)).toEqual(true);
    expect(await openChannel(channel3, db, ws, cs)).toEqual(false);
    expect(await openChannel(channel4, db, ws, cs)).toEqual(false);
    await db.removeMessage(newPMessage.M_id, newChannel.id);
    await db.removeMessage(newMessge.M_id, newChannel.id);
  });
});

const identifier = createSeparateFiles(__filename);
const db = createTestDb('open-encrypted-channel-test' + identifier);

describe('Open encrypted channel', async () => {
  // const db: Query = new Query(
  //   file_name_open,
  //   './database-files/database-test/database-channels-test/messages',
  //   './database-files/database-test/database-files-shared-js',
  // );
  db.loadUsersAndChannels();
  const newChannel: Channel = {
    name: 'channel',
    id: 'channelID',
    users: [],
    messages: [],
    files: [],
    isEncrypted: true,
  };
  const newUser: User = {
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
  const newUser2: User = {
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

  const user1Keys = generateKeyPair();
  const user2Keys = generateKeyPair();

  const encrMsg: [string, string][] = [
    ['user1', encryptData(user1Keys.publicKey, Buffer.from('message')).toString('base64')],
    ['user2', encryptData(user2Keys.publicKey, Buffer.from('message')).toString('base64')],
  ];

  const newMessge: Message = {
    M_id: calculateHash('now'),
    time: 'now',
    sender: newUser.user,
    msg: encrMsg,
    channel: newChannel.id,
  };
  const newPMessage: Message = {
    M_id: calculateHash('nowq'),
    time: 'nowq',
    sender: newUser.user,
    msg: encrMsg,
    to: newUser.user,
    channel: newChannel.id,
  };
  db.addUser(newUser);
  db.addChannel(newChannel);
  await db.saveUsersAndChannels();
  const ws: MockIWebSocket = new MockIWebSocket('https://encrypted-channel-test');
  const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://other-encrypted-channel-test'));
  db.joinChannel(newUser.user, newChannel.id);
  await db.addMessage(newMessge);
  await db.addMessage(newPMessage);
  await db.storeAllMessages();

  await db.saveUsersAndChannels();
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
  await db.saveUsersAndChannels();

  it('fails to open encrypted channel when public keys are not present', async () => {
    expect(await openChannel(channel2, db, ws, cs)).toEqual(false);
  });

  it(`doesn't throw an error when open channel is used`, async () => {
    db.addKey(newUser.user, user1Keys.publicKey, 'public');

    expect(await openChannel(channel2, db, ws, cs)).toEqual(true);
    expect(await openChannel(channel3, db, ws, cs)).toEqual(false);
    expect(await openChannel(channel4, db, ws, cs)).toEqual(false);
  });
});

afterAll(() => {
  deleteTestDb('open-encrypted-channel-test' + identifier);
});

describe('CloseChannel Test', async () => {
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
    username: 'user1',
    hashed_pass: 'paswoord',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: 'today',
  };
  const newUser2: User = {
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
  db.addUser(newUser);
  db.addChannel(newChannel);
  await db.saveUsersAndChannels();
  const channel: ChannelInfo = { channelName: 'channel', channelID: 'channelID', user: 'user1', action: 'join' };
  const ws: MockIWebSocket = new MockIWebSocket('https://gfchvbjn');
  const cs: ChatServer = new ChatServer(new MockWebSocketServer('https://ddxtcfghjbkn'));
  await joinChannel(channel, db, ws, cs);
  it(`doesn't throw an error when user opens channel is used`, async () => {
    await db.saveUsersAndChannels();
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

afterAll(() => {
  const originalContentChannels = {
    clients: [],
    channels: [],
  };
  const filePath_join = file_name_join;
  const filePath_open = file_name_open;
  fs.writeFileSync(filePath_join, JSON.stringify(originalContentChannels, null, 2));
  fs.writeFileSync(filePath_open, JSON.stringify(originalContentChannels, null, 2));
  if (fs.existsSync('./database-files/database-test/database-channels-test/messages/channelID.json')) {
    fs.unlinkSync('./database-files/database-test/database-channels-test/messages/channelID.json');
  }
  mkdirAdv('./database-files/database-test/database-channels-test/database-keys');
  const originalContent = {
    clients: [],
    channels: [],
  };
  const filePath = file_name;
  fs.writeFileSync(filePath, JSON.stringify(originalContent, null, 2));
});
