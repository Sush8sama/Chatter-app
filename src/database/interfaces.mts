import type { UserId, ChannelId, UserNick, ChannelName, MessageId } from '../protocol/proto.mjs';

export interface DatabaseClientsChannels {
  client: User[];
  channel: Channel[];
}

export interface DatabaseMessages {
  message: Message[];
}

export interface User {
  user: UserId;
  username?: UserNick;
  hashed_pass: string;
  channels: ChannelId[];
  last_seen: string;
}

export interface Message {
  M_id: MessageId;
  time: string;
  sender: UserId;
  to?: UserId;
  msg: string;
  channel: ChannelId;
}

export interface Channel {
  name: ChannelName;
  id: ChannelId;
  users: UserId[];
  messages: MessageId[];
}
