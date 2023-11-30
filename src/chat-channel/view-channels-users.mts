// @author Luna Mei Baeyens
// @date 2023-11-24

import type { User } from '../database/interfaces.mjs';
import type { Query } from '../database/queries.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import {
  ViewChannelResponse,
  type ViewChannel,
  ViewUsersResponse,
} from '../help-functions/type-parsing/protocol-types.mjs';
import type { IWebSocket } from '../protocol/ws-interface.mjs';

/**
 * Sends all the channels back a user joined
 * TODO?: all channelNames + (all channelIDs) + users in channel
 */
export function viewChannels(viewChannel: ViewChannel, db: Query, ws: IWebSocket) {
  db.loadUsersAndChannels();
  const user: User | undefined = db.getUser(viewChannel);
  if (user !== undefined) {
    const response: ViewChannelResponse = ViewChannelResponse.parse(user.channels);
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewChannelResponse', ws);
  }
}

export function viewUsers(viewChannel: ViewChannel, db: Query, ws: IWebSocket) {
  db.loadUsersAndChannels();
  const channel = db.getChannel(viewChannel);
  if (channel !== undefined) {
    const response: ViewUsersResponse = ViewUsersResponse.parse(channel.users);
    const responseString = JSON.stringify(response);
    sendData(responseString, 'ViewUsersResponse', ws);
  }
}
