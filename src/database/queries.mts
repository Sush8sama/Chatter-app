import type { User, Channel, Message, DatabaseMessages, DatabaseClientsChannels } from './interfaces.mjs';
import type { ChannelId, UserId, MessageId } from '../protocol/proto.mjs';
import { promises, existsSync, readdirSync, readFileSync, writeFileSync } from 'fs';

export class Query {
  database_clients_channels: string;
  database_messages: string;

  constructor(database_clients_channels: string, database_messages: string) {
    this.database_clients_channels = database_clients_channels;
    this.database_messages = database_messages;
  }

  addUser(client: User) {}

  addChannel(channel: Channel): void {
    const database = readFileSync(this.database_clients_channels, 'utf-8');
    const dataParsed = JSON.parse(database) as DatabaseClientsChannels;

    if (dataParsed.channels.some((existingChannel) => existingChannel.id === channel.id)) {
      console.log('Channel already exists');
    } else {
      dataParsed.channels.push(channel);
      writeFileSync(this.database_clients_channels, JSON.stringify(dataParsed, null, 2), 'utf-8');
      console.log('Successfully added new channel');
    }
  }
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

  removeChannel(channel: ChannelId): void {
    const database = readFileSync(this.database_clients_channels, 'utf-8');
    const dataParsed = JSON.parse(database) as DatabaseClientsChannels;

    if (dataParsed.channels.some((existingChannel) => existingChannel.id !== channel)) {
      console.log('Channel does not exist');
    } else {
      for (const chan of dataParsed.channels) {
        if (chan.id === channel) {
          const indexOfChannel = dataParsed.channels.indexOf(chan);
          dataParsed.channels.splice(indexOfChannel);
          writeFileSync(this.database_clients_channels, JSON.stringify(dataParsed, null, 2), 'utf-8');
          console.log('Channel removed succesfully');
        }
      }
    }
  }

  updateUser(user: User) {}

  updateChannel(channel: Channel): void {
    const database = readFileSync(this.database_clients_channels, 'utf-8');
    const dataParsed = JSON.parse(database) as DatabaseClientsChannels;

    if (dataParsed.channels.some((existingChannel) => existingChannel.id !== channel.id)) {
      console.log('Channel does not exist');
    } else {
      for (let i = 0; i < dataParsed.channels.length; i++) {
        if (dataParsed.channels[i]?.id === channel.id) {
          dataParsed.channels[i] = channel;
          writeFileSync(this.database_clients_channels, JSON.stringify(dataParsed, null, 2), 'utf-8');
          console.log('Channel succesfully updated');
        }
      }
    }
  }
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

  getUser(userid: UserId) {}

  getChannel(channelid: ChannelId): Channel | void {
    const database = readFileSync(this.database_clients_channels, 'utf-8');
    const dataParsed = JSON.parse(database) as DatabaseClientsChannels;

    for (const chanid of dataParsed.channels) {
      if (chanid.id === channelid) {
        return chanid;
      }
    }
    console.log('Channel was not found');
  }
}
