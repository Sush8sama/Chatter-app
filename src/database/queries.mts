import type { User, Channel, Message } from './interfaces.mjs';
import type { ChannelId, UserId, MessageId } from '../protocol/proto.mjs';

export class Query {
  database_clients_channels: string;
  database_messages: string;

  constructor(database_clients_channels: string, database_messages: string) {
    this.database_clients_channels = database_clients_channels;
    this.database_messages = database_messages;
  }

  addUser(client: User) {}

  addChannel(channel: Channel) {}

  addMessage(message: Message) {}

  removeUser(userID: UserId) {}

  removeChannel(channel: ChannelId) {}

  removeMessage(message: MessageId) {}

  updateUser(user: User) {}

  upateChannel(channel: Channel) {}

  getUser(userid: UserId) {}

  getChannel(channelid: ChannelId) {}

  getMessage(messageid: MessageId) {}
}
