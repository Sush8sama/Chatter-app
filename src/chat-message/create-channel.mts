import type { ChannelInfo } from '../chat-channel/channels.mjs';
import type { Channel } from '../database/interfaces.mjs';
import type { Query } from '../database/queries.mjs';

export function createChannel(channel: ChannelInfo, db: Query) {
  db.loadUsersAndChannels();
  const oldChannel = db.getChannel(channel.channelID);
  if (oldChannel === undefined) {
    const newChannel: Channel = {
      name: channel.channelName,
      id: channel.channelID,
      users: [],
      messages: [],
      files: [],
    };
    db.addChannel(newChannel);
  }
  db.saveUsersAndChannels();
}
