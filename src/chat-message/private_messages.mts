// @author Joran Dams
// @date 2024-03-09

import { openChannel, type ChannelInfo } from '../chat-channel/channels.mjs';
import type { ChatServer } from '../chat-server/chat-server.mjs';
import type { Channel } from '../database/interfaces.mjs';
import { Query } from '../database/queries.mjs';
import { FriendInfo } from '../help-functions/type-parsing/protocol-types.mjs';
import type { IWebSocket } from '../protocol/ws-interface.mjs';

//sends a message in a channel with just 2 people in it
export async function send_private(
  request: FriendInfo,
  db: Query,
  ws: IWebSocket,
  cs: ChatServer,
  isEncrypted: boolean,
) {
  db.loadUsersAndChannels();
  const friend = request.receiver;
  const person = request.sender;
  const chan_name = [request.receiver, request.sender].sort().join('') + 'private'.repeat(3);

  const channels = db.getChannelsWithName(chan_name);

  const channel_request: ChannelInfo = {
    channelName: chan_name,
    channelID: chan_name,
    user: person,
    action: 'open',
  };

  if (channels.length === 0) {
    console.log('TEST');

    const newChannel: Channel = {
      name: chan_name,
      id: chan_name,
      users: [friend, person],
      messages: [],
      files: [],
      channelType: 'private',
      isEncrypted: isEncrypted,
    };
    db.addChannel(newChannel);

    await db.saveUsersAndChannels();
  }
  console.log('TEST');
  await openChannel(channel_request, db, ws, cs);
}
