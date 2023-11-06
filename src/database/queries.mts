import type { User, Channel, Message, DatabaseMessages } from './interfaces.mjs';
import type { ChannelId, UserId, MessageId } from '../protocol/proto.mjs';
import { promises, existsSync, readdirSync } from 'fs';

export class Query {
  database_clients_channels: string;
  database_messages: string;

  constructor(database_clients_channels: string, database_messages: string) {
    this.database_clients_channels = database_clients_channels;
    this.database_messages = database_messages;
  }

  addUser(client: User) {}

  addChannel(channel: Channel) {}

  async addMessage(message: Message) {
    const time = message.time.split(' ');
    const date = time[0];
    const path = this.database_messages + '/' + date + '.json';
    if (existsSync(path)) {
      const file = await promises.readFile(path, 'utf8');
      const database = JSON.parse(file) as DatabaseMessages;
      database.messages.push(message);
      await promises.writeFile(path, JSON.stringify(database, undefined, 2));
    } else {
      const database: DatabaseMessages = { messages: [] };
      database.messages.push(message);
      await promises.writeFile(path, JSON.stringify(database, undefined, 2));
    }
  }

  removeUser(userID: UserId) {}

  removeChannel(channel: ChannelId) {}

  async removeMessage(message: MessageId) {
    const files_messages: string[] = readdirSync(this.database_messages);
    for (const file of files_messages) {
      const current_file = await promises.readFile(this.database_messages + '/' + file, 'utf8');
      const current_database = JSON.parse(current_file) as DatabaseMessages;
      const len = current_database.messages.length;
      current_database.messages = current_database.messages.filter((msg) => {
        msg.M_id !== message;
      });
      if (len !== current_database.messages.length) {
        await promises.writeFile(this.database_messages + '/' + file, JSON.stringify(current_database, undefined, 2));
        break;
      }
    }
  }

  updateUser(user: User) {}

  upateChannel(channel: Channel) {}

  getUser(userid: UserId) {}

  getChannel(channelid: ChannelId) {}

  async getMessage(messageid: MessageId) {
    const files_messages: string[] = readdirSync(this.database_messages);
    for (const file of files_messages) {
      const current_file = await promises.readFile(this.database_messages + '/' + file, 'utf8');
      const current_database = JSON.parse(current_file) as DatabaseMessages;
      for (const msg of current_database.messages) {
        if (msg.M_id === messageid) {
          return msg;
        }
      }
    }
    return undefined;
  }
}
