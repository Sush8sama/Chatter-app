// @author Luna Mei Baeyens, Joran Dams
// @date 2023-10-30
import type { Channel } from 'diagnostics_channel';
import ws from '../chat-client/chat-client.mjs';

interface ChannelJoin {
  email: string;
  channelID: string;
}

interface ChannelJoined {
  email: string;
  channelId: string;
}

export function joinChannel(channel: ChannelJoin) {
  const channelString = JSON.stringify(channel, null);
  ws.send(channelString);
}

//const channel: ChannelJoin = { email: 'juran.dams2003@gmail.com', channelID: 'Channel' };
//joinChannel(channel);
