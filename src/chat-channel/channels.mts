// @author Luna Mei Baeyens, Joran Dams
// @date 2023-10-30
//import wsServer from '../chat-server/chat-server-script.mjs';
import { Query } from '../database/queries.mjs';

export interface ChannelInfo {
  channelName: string;
  channelID: string;
  user: string;
  action: string;
}

export function joinChannel(channelRequest: ChannelInfo, db: Query) {
  db.loadUsersAndChannels();
  const oldChannel = db.getChannel(channelRequest.channelID);
  if (oldChannel !== undefined) {
    oldChannel.users.push(channelRequest.user);
    db.updateChannel(oldChannel);
  }
  checkJoinedUser(channelRequest, db);
  db.saveUsersAndChannels();
  //for (const client of wsServer.clients) {
  //  client.send(channelRequest.user + ' joined channel ' + channelRequest.channelID);
  //}
}

export function leaveChannel(channelRequest: ChannelInfo, db: Query) {
  db.loadUsersAndChannels();
  const oldChannel = db.getChannel(channelRequest.channelID);
  if (oldChannel !== undefined) {
    for (const user of oldChannel.users) {
      if (channelRequest.user === user) {
        oldChannel.users.splice(oldChannel.users.indexOf(channelRequest.user, 0), 1);
        db.updateChannel(oldChannel);
        //for (const client of wsServer.clients) {
        //  client.send(channelRequest.user + ' left channel ' + channelRequest.channelID);
        //}
        checkLeftUser(channelRequest, db);
      } else {
        console.log('user not in channel');
      }
    }
  } else {
    console.log('channel does not exist!');
  }
  db.saveUsersAndChannels();
}

function checkJoinedUser(channelRequest: ChannelInfo, db: Query) {
  const oldUser = db.getUser(channelRequest.user);
  if (oldUser !== undefined) {
    oldUser.channels.push(channelRequest.channelID);
    db.updateUser(oldUser);
    db.saveUsersAndChannels();
  }
}

function checkLeftUser(channelRequest: ChannelInfo, db: Query) {
  console.log('hi');
  const oldUser = db.getUser(channelRequest.user);
  if (oldUser !== undefined) {
    oldUser.channels.splice(oldUser.channels.indexOf(channelRequest.channelID, 0), 1);
    db.updateUser(oldUser);
    db.saveUsersAndChannels();
  }
}
