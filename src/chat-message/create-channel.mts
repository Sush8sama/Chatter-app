// @author Luna Mei Baeyens
// @date 2023-11-21

import type { ChannelInfo } from '../chat-channel/channels.mjs';
import type { Channel } from '../database/interfaces.mjs';
import type { Query } from '../database/queries.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import type { ChannelResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import type { IWebSocket } from '../protocol/ws-interface.mjs';

/**
 * Creates a new channel.
 * Takes ChannelInfo, database and IWebSocket of user who creates channel as input.
 */
export async function createChannel(channel: ChannelInfo, db: Query, ws: IWebSocket, isEncrypted: boolean = false) {
  db.loadUsersAndChannels();
  const response: ChannelResponse = {
    goal: 'channel',
    message: '',
  };
  const oldChannel = db.getChannel(channel.channelID);
  if (oldChannel === undefined) {
    if (channel.channelName.length <= 20) {
      const newChannel: Channel = {
        name: channel.channelName,
        id: channel.channelID,
        users: [channel.user],
        messages: [],
        files: [],
        isEncrypted: isEncrypted, // TODO: remove if false?
      };
      db.addChannel(newChannel);
      response.message = `Succesfully created and joined channel '${channel.channelName}'.`;
    } else {
      response.message =
        `Failed to create channel '` +
        channel.channelName +
        `'. Reason: channel name is too long (max. 20 characters).`;
    }
  } else {
    response.message = `Failed to create channel '` + channel.channelName + `'. Reason: channel already exists.`;
  }
  sendData(JSON.stringify(response), 'ChannelResponse', ws);
  await db.saveUsersAndChannels();
}
