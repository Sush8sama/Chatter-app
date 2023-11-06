// @author Luna Mei Baeyens, Joran Dams
// @date 2023-10-30
import wsServer from '../chat-server/chat-server-script.mjs';

export interface ChannelInfo {
  email: string;
  channelID: string;
  action: string;
}

interface Channels {
  channel: {
    channelID: string;
    users: string[];
    messageID: string[];
  }[];
}

const allChannels: Channels = { channel: [] };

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

function joinChannel(channelRequest: ChannelInfo) {
  let channelExists: boolean = false;
  for (const channel of allChannels.channel) {
    const oldChannel: ChannelInfo = {
      channelID: channel.channelID,
      email: channelRequest.email,
      action: 'leave',
    };
    leaveChannel(oldChannel);
  }
  for (const channel of allChannels.channel) {
    if (channelRequest.channelID === channel.channelID) {
      channel.users.push(channelRequest.email);
      channelExists = true;
    }
  }
  if (!channelExists) {
    const newChannel = {
      channelID: channelRequest.channelID,
      users: [channelRequest.email],
      messageID: [],
    };
    allChannels.channel.push(newChannel);
  }
  for (const client of wsServer.clients) {
    client.send(channelRequest.email + ' joined channel ' + channelRequest.channelID);
  }
}

function leaveChannel(channelRequest: ChannelInfo) {
  let channelExists: boolean = false;
  for (const channel of allChannels.channel) {
    if (channelRequest.channelID === channel.channelID) {
      channelExists = true;
      for (const user of channel.users) {
        if (channelRequest.email === user) {
          channel.users.splice(channel.users.indexOf(user, 0), 1);
          for (const client of wsServer.clients) {
            client.send(channelRequest.email + ' left channel ' + channelRequest.channelID);
          }
        } else {
          console.log('user not in channel');
        }
      }
    }
  }
  if (!channelExists) {
    console.log('channel doens"t exist!');
  }
}
