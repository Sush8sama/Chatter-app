//@authors Kobe Raspoet, Abtin Mojarad, Yusuf Taskiran

import type { User, Channel, Message, DatabaseMessages, DatabaseClientsChannels } from './interfaces.mjs';
import type { ChannelId, UserId, MessageId, UserNick, ChannelName } from '../protocol/proto.mjs';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'fs';

/**
 * a class with built-in functions to modify or request data from the database
 */
export class Query {
  //path to clients-channels file
  database_clients_channels: string;
  //path to messages folder
  database_messages: string;

  constructor(database_clients_channels: string, database_messages: string) {
    this.database_clients_channels = database_clients_channels;
    this.database_messages = database_messages;
  }

  /**
   * adds a user to the database if not already present, user can't already be in a channel!
   * @param client
   */
  addUser(client: User) {
    //user can't be in a channel already (user is new)
    if (client.channels.length !== 0) {
      console.log('invalid user addition, already has channels');
      return;
    }

    // Read file
    const dataContent = readFileSync(this.database_clients_channels, 'utf-8');
    const parsedData = JSON.parse(dataContent) as DatabaseClientsChannels;
    // User present check
    if (parsedData && parsedData.clients) {
      for (const user of parsedData.clients) {
        if (user.user === client.user) {
          console.log('Client already present');
          return;
        }
      }
      // Add to list
      parsedData.clients.push(client);
      // Write to file
      writeFileSync(this.database_clients_channels, JSON.stringify(parsedData, null, 2), 'utf-8');
    }
  }

  /**
   * adds a channel to the database if it doesn't exist already, users have to be present in the database
   * @param channel
   */
  addChannel(channel: Channel): void {
    const database = readFileSync(this.database_clients_channels, 'utf-8');
    const dataParsed = JSON.parse(database) as DatabaseClientsChannels;

    //if channel already there
    if (dataParsed.channels.some((existingChannel) => existingChannel.id === channel.id)) {
      console.log('Channel already exists');
    } else {
      //check if all users exist and add this channel to their channels
      for (const userID of channel.users) {
        const new_user = dataParsed.clients.find((client) => client.user === userID);
        if (new_user === undefined) {
          console.log('user in users array does not exist');
          return;
        }
        new_user.channels.push(channel.id);
        dataParsed.clients = dataParsed.clients.filter((client) => client.user !== new_user.user);
        dataParsed.clients.push(new_user);
      }
      dataParsed.channels.push(channel);
      writeFileSync(this.database_clients_channels, JSON.stringify(dataParsed, null, 2), 'utf-8');
    }
  }
  /**
   * adds message to the database
   * @param message
   */
  addMessage(message: Message) {
    //get date of message transmission
    const time = message.time.split(' ');
    const date = time[0];
    const path = this.database_messages + '/' + date + '.json';
    //check if file of that date already exists or not
    if (existsSync(path)) {
      const file = readFileSync(path, 'utf8');
      const database = JSON.parse(file) as DatabaseMessages;
      database.messages.push(message);
      writeFileSync(path, JSON.stringify(database, undefined, 2));
    } else {
      const database: DatabaseMessages = { messages: [] };
      database.messages.push(message);
      writeFileSync(path, JSON.stringify(database, undefined, 2));
    }
  }

  /**
   * removes a user from the database
   * @param userID
   */
  removeUser(userID: UserId) {
    const dataContent = readFileSync(this.database_clients_channels, 'utf-8');
    const parsedData = JSON.parse(dataContent) as DatabaseClientsChannels;
    //filter for user and filter for all without user
    const filtered = parsedData.clients.filter((user) => userID === user.user);
    const filtered_without_user = parsedData.clients.filter((user) => userID !== user.user);
    if (filtered.length === 0) {
      console.log('Client not present');
      return;
    }
    //filter the channels members
    const filtered_channels = new Array<Channel>();
    for (const channel of parsedData.channels) {
      //if user was a member of this channel
      if (filtered[0]!.channels.includes(channel.id)) {
        const new_channel: Channel = {
          name: channel.name,
          id: channel.id,
          users: channel.users.filter((user) => user !== userID),
          messages: channel.messages,
        };
        //don't add empty channel
        if (new_channel.users.length !== 0) filtered_channels.push(new_channel);
      } else {
        filtered_channels.push(channel);
      }
    }
    parsedData.channels = filtered_channels;
    parsedData.clients = filtered_without_user;
    writeFileSync(this.database_clients_channels, JSON.stringify(parsedData, null, 2), 'utf-8');
  }

  /**
   * removes a message from the database
   * @param message: messageId
   */
  removeMessage(message: MessageId) {
    const files_messages: string[] = readdirSync(this.database_messages);
    //check in message files
    for (const file of files_messages) {
      const current_file = readFileSync(this.database_messages + '/' + file, 'utf8');
      const current_database = JSON.parse(current_file) as DatabaseMessages;
      const len = current_database.messages.length;
      //filter out messages with the same id as input
      current_database.messages = current_database.messages.filter((msg) => {
        msg.M_id !== message;
      });
      //if there were messages with the same id, write the filtered result to the file
      if (len !== current_database.messages.length) {
        writeFileSync(this.database_messages + '/' + file, JSON.stringify(current_database, undefined, 2));
        return;
      }
    }
  }

  /**
   * removes a channel from the database
   * @param channel
   */
  removeChannel(channel: ChannelId): void {
    const database = readFileSync(this.database_clients_channels, 'utf-8');
    const dataParsed = JSON.parse(database) as DatabaseClientsChannels;

    if (!dataParsed.channels.some((existingChannel) => existingChannel.id === channel)) {
      console.log('Channel does not exist');
    } else {
      for (const chan of dataParsed.channels) {
        if (chan.id === channel) {
          const indexOfChannel = dataParsed.channels.indexOf(chan);
          dataParsed.channels.splice(indexOfChannel);
          //remove channel id from its users
          for (const user of chan.users) {
            const new_user = dataParsed.clients.filter((client) => client.user === user)[0];
            if (new_user === undefined) return;
            new_user.channels = new_user.channels.filter((c) => c !== channel);
            dataParsed.clients = dataParsed.clients.filter((client) => client.user !== user);
            dataParsed.clients.push(new_user);
          }
          writeFileSync(this.database_clients_channels, JSON.stringify(dataParsed, null, 2), 'utf-8');
          return;
        }
      }
    }
  }

  /**
   * updates a User in the database
   * @param client: User with updated fields (except id)
   */
  updateUser(client: User) {
    // Read file
    const dataContent = readFileSync(this.database_clients_channels, 'utf-8');
    const parsedData = JSON.parse(dataContent) as DatabaseClientsChannels;

    // User present check
    if (parsedData && parsedData.clients) {
      for (const user of parsedData.clients) {
        if (user.user === client.user) {
          // Update user info
          user.user = client.user;
          if (client.username !== undefined) {
            user.username = String(client.username);
          }
          user.channels = client.channels;
          user.hashed_pass = client.hashed_pass;
          user.last_seen = client.last_seen;
          writeFileSync(this.database_clients_channels, JSON.stringify(parsedData, null, 2), 'utf-8');
          return;
        }
      }
    }
    console.log('User not present');
  }

  /**
   * update channel in the database
   * @param channel : channel with updated fields (except id)
   */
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
          return;
        }
      }
    }
  }
  /**
   * gets message in database
   * @param messageid
   * @returns message | undefined
   */
  getMessage(messageid: MessageId) {
    const files_messages: string[] = readdirSync(this.database_messages);
    //check all files
    for (const file of files_messages) {
      const current_file = readFileSync(this.database_messages + '/' + file, 'utf8');
      const current_database = JSON.parse(current_file) as DatabaseMessages;
      for (const msg of current_database.messages) {
        if (msg.M_id === messageid) {
          return msg;
        }
      }
    }
    return undefined;
  }

  /**
   * get a user from the database
   * @param userid
   * @returns User | undefined
   */
  getUser(userid: UserId) {
    // Read file
    const dataContent = readFileSync(this.database_clients_channels, 'utf-8');
    const parsedData = JSON.parse(dataContent) as DatabaseClientsChannels;

    // User present check
    if (parsedData && parsedData.clients) {
      for (const user of parsedData.clients) {
        if (user.user === userid) {
          // return user
          return user;
        }
      }
    }
    console.log('Client not present');
    return undefined;
  }

  /**
   * get a channel from the database
   * @param channelid
   * @returns channel | undefined
   */
  getChannel(channelid: ChannelId): Channel | void {
    const database = readFileSync(this.database_clients_channels, 'utf-8');
    const dataParsed = JSON.parse(database) as DatabaseClientsChannels;
    for (const chanid of dataParsed.channels) {
      if (chanid.id === channelid) {
        return chanid;
      }
    }
    console.log('Channel was not found');
    return undefined;
  }

  /**
   * get Users with a specific nickname (not unique)
   * @param user_name: nickname
   * @returns array with Users
   */
  getUsersWithUsername(user_name: UserNick) {
    // Read file
    const dataContent = readFileSync(this.database_clients_channels, 'utf-8');
    const parsedData = JSON.parse(dataContent) as DatabaseClientsChannels;
    const result: User[] = [];
    for (const user of parsedData.clients) {
      if (user.username && user.username.toLowerCase() === user_name.toLowerCase()) result.push(user);
    }
    return result;
  }

  /**
   * get Channels with a specific name (not unique)
   * @param channel_name
   * @returns Array with channels
   */
  getChannelsWithName(channel_name: ChannelName) {
    const database = readFileSync(this.database_clients_channels, 'utf-8');
    const dataParsed = JSON.parse(database) as DatabaseClientsChannels;
    const result: Channel[] = [];
    for (const channel of dataParsed.channels) {
      if (channel.name.toLowerCase() === channel_name.toLowerCase()) result.push(channel);
    }
    return result;
  }

  /**
   * get channels with users with nicknames of input
   * @param users_names : list of user nicknames
   * @returns array of channels with users with user with these nicknames
   */
  getChannelsWithUsers(users_names: UserNick[]) {
    const database = readFileSync(this.database_clients_channels, 'utf-8');
    const dataParsed = JSON.parse(database) as DatabaseClientsChannels;
    let users: User[] = [];
    for (const name of users_names) {
      users = users.concat(...this.getUsersWithUsername(name));
    }
    const result: Channel[] = [];
    if (users.length === 0) return result;
    for (const channel of dataParsed.channels) {
      if (users.every((user) => channel.users.includes(user.user))) result.push(channel);
    }
    return result;
  }

  /**
   * adds user to channel
   * @param user: id
   * @param channel: id
   */
  joinChannel(user: UserId, channel: ChannelId) {
    const database = readFileSync(this.database_clients_channels, 'utf-8');
    const dataParsed = JSON.parse(database) as DatabaseClientsChannels;
    for (const chan of dataParsed.channels) {
      if (chan.id === channel) {
        for (const client of dataParsed.clients) {
          if (client.user === user) {
            //check if already present
            if (chan.users.includes(user) || client.channels.includes(channel)) return;
            chan.users.push(user);
            client.channels.push(channel);
            dataParsed.clients.push(client);
            writeFileSync(this.database_clients_channels, JSON.stringify(dataParsed, null, 2), 'utf-8');
            return;
          }
        }
        console.log('user does not exist');
        return;
      }
    }
    console.log('Channel does not exist');
    return;
  }

  /**
   * removes user from channel
   * @param user: id
   * @param channel: id
   */
  leaveChannel(user: UserId, channel: ChannelId) {
    const database = readFileSync(this.database_clients_channels, 'utf-8');
    const dataParsed = JSON.parse(database) as DatabaseClientsChannels;
    for (const chan of dataParsed.channels) {
      if (chan.id === channel) {
        dataParsed.channels = dataParsed.channels.filter((c) => c.id !== channel);
        chan.users = chan.users.filter((usr) => usr !== user);
        dataParsed.channels.push(chan);
        //remove channel id from user
        for (const client of dataParsed.clients) {
          if (client.user === user) {
            dataParsed.clients = dataParsed.clients.filter((u) => u.user !== user);
            client.channels = client.channels.filter((c) => c !== channel);
            dataParsed.clients.push(client);
            writeFileSync(this.database_clients_channels, JSON.stringify(dataParsed, null, 2), 'utf-8');
            return;
          }
        }
        console.log('user does not exist');
        return;
      }
    }
    console.log('Channel does not exist');
    return;
  }
}
