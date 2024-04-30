// @authors Kobe raspoet, Yusuf Taskiran, Abtin Mojarad
// @date 5/11/2023

import type { UserId, ChannelId, UserNick, ChannelName, MessageId, FileId } from '../protocol/proto.mjs';

export interface DatabaseClientsChannels {
  clients: User[];
  channels: Channel[];
}

// export interface DatabaseMessages {
//   messages: Map<number, Message>;
// }

export interface User {
  user: UserId;
  username: UserNick;
  hashed_pass: string;
  salt: string;
  channels: ChannelId[];
  friends: UserId[];
  friend_requests: UserId[];
  invites: { user: UserId; channel: ChannelId }[];
  last_seen: string;
}

export interface Message {
  M_id: MessageId;
  time: string;
  sender: UserId;
  to?: UserId;
  msg: string | [string, string][];
  channel: ChannelId;
}

export interface Channel {
  name: ChannelName;
  id: ChannelId;
  users: UserId[];
  messages: MessageId[];
  files: FileId[];
  isEncrypted?: boolean;
  channelType?: string;
}
