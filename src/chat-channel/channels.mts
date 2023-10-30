// @author Luna Mei Baeyens, Joran Dams
// @date 2023-10-30
import type { Channel } from 'diagnostics_channel';
import WebSocket from 'ws';

const ws = new WebSocket('ws://127.0.0.1:8080/');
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
  ws.on('open', () => {
    ws.send(channelString);
  });
}

//const channel: ChannelJoin = { email: 'juran.dams2003@gmail.com', channelID: 'Channel' };
//joinChannel(channel);
