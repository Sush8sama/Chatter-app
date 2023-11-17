// @author Luna Mei Baeyens, Joran Dams
// @date 2023-10-30
import wsServer from '../chat-server/chat-server-script.mjs';
import type { Channel, User } from '../database/interfaces.mjs';
import { Query } from '../database/queries.mjs';

//let file_name: string;
//if (__filename.endsWith('.mjs')) {
//  file_name = './src/database/database-test/database-clients-channels-test1.json';
//} else {
//  file_name = './src/database/database-test/database-clients-channels-test2.json';
//}

const db: Query = new Query(
  './src/database/database-clients-channels.json',
  './src/database/database-test/database-messages-test',
);

export interface ChannelInfo {
  channelName: string;
  channelID: string;
  user: string;
  action: string;
}

export function userInput(clientInput: string) {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const channel: ChannelInfo = JSON.parse(clientInput);
  switch (channel.action) {
    case 'join':
      joinChannel(channel);
      break;
    case 'leave':
      leaveChannel(channel);
      break;
  }
}

export function joinChannel(channelRequest: ChannelInfo) {
  const oldChannel = db.getChannel(channelRequest.channelID);
  if (oldChannel === undefined) {
    const newChannel: Channel = {
      name: channelRequest.channelName,
      id: channelRequest.channelID,
      users: [channelRequest.user],
      messages: [],
    };
    db.addChannel(newChannel);
  } else {
    oldChannel.users.push(channelRequest.user);
    db.updateChannel(oldChannel);
  }
  checkJoinedUser(channelRequest);
  for (const client of wsServer.clients) {
    client.send(channelRequest.user + ' joined channel ' + channelRequest.channelID);
  }
}

export function leaveChannel(channelRequest: ChannelInfo) {
  const oldChannel = db.getChannel(channelRequest.channelID);
  if (oldChannel !== undefined) {
    for (const user of oldChannel.users) {
      if (channelRequest.user === user) {
        oldChannel.users.splice(oldChannel.users.indexOf(channelRequest.user, 0), 1);
        db.updateChannel(oldChannel);
        for (const client of wsServer.clients) {
          client.send(channelRequest.user + ' left channel ' + channelRequest.channelID);
        }
        checkLeftUser(channelRequest);
      } else {
        console.log('user not in channel');
      }
    }
  } else {
    console.log('channel doens"t exist!');
  }
}

function checkJoinedUser(channelRequest: ChannelInfo) {
  const oldUser = db.getUser(channelRequest.user);
  if (oldUser === undefined) {
    const newUser: User = {
      user: channelRequest.user,
      username: channelRequest.user,
      hashed_pass: 'paswoord',
      channels: [channelRequest.channelID],
      last_seen: new Date().toUTCString(),
    };
    db.addUser(newUser);
  } else {
    oldUser.channels.push(channelRequest.channelID);
    db.updateUser(oldUser);
  }
}

function checkLeftUser(channelRequest: ChannelInfo) {
  const oldUser = db.getUser(channelRequest.user);
  if (oldUser !== undefined) {
    oldUser.channels.splice(oldUser.channels.indexOf(channelRequest.channelID, 0), 1);
    db.updateUser(oldUser);
  }
}
