//@authors Kobe Raspoet, Abtin Mojarad, Yusuf Taskiran
import path from 'path';

import type { User, Channel, Message, DatabaseMessages, DatabaseClientsChannels } from './interfaces.mjs';
import type { ChannelId, UserId, MessageId, UserNick, ChannelName, FileId } from '../protocol/proto.mjs';
import {
  unlink,
  existsSync,
  readFileSync,
  readFile,
  writeFileSync,
  unlinkSync,
  writeFile,
  mkdirSync,
  promises as fsPromises,
} from 'fs';
import { debug, error } from 'console';
import { Locks } from './locks.mjs';
import { HashIndexObject } from './index.mjs';

//1 year in ms
const PURGE_TIME = 365 * 24 * 60 * 60 * 1000;
const MAX_BUFFER = 10;

/**
 * a class with built-in functions to modify or request data from the database
 * INITIALIZE:
 *  - arguments are paths to database files/folders
 */
export class Query {
  //path to clients-channels file
  database_clients_channels: string;
  //path to messages folder
  database_messages: string;
  //path to shared files folder;
  database_files: string;
  //path to user keys folder
  database_keys: string;
  //users and channels
  // users: User[];
  // channels: Channel[];
  //messages
  messsages = new Map<ChannelId, Message[]>();
  // channel_map = new Map<ChannelId, Channel>();
  // user_map = new Map<UserId, User>();
  //hashtables
  hashtableClient = new HashIndexObject();
  hashtableChannel = new HashIndexObject();
  //lock

  constructor(database_clients_channels: string, database_messages: string, database_files: string) {
    this.database_clients_channels = database_clients_channels;
    this.database_messages = database_messages;
    this.database_files = database_files;

    // TODO: tmp solution
    const root = path.dirname(database_clients_channels);
    this.database_keys = path.join(root, 'database-keys');
    if (!existsSync(this.database_keys)) {
      mkdirSync(this.database_keys);
    }

    // this.users = [];
    // this.channels = [];
  }

  /**
   * loads user and channels data from database files to local
   */

  loadUsersAndChannels(): boolean {
    const data = readFileSync(this.database_clients_channels, 'utf8');
    const parsedData = JSON.parse(data) as DatabaseClientsChannels;
    // this.user_map.clear();
    // parsedData.clients.map((client) => {
    //   this.user_map.set(client.user, client);
    // });
    // this.users = parsedData.clients;
    for (const client of parsedData.clients) {
      this.hashtableClient.add(client.user, client);
    }
    for (const channel of parsedData.channels) {
      this.hashtableChannel.add(channel.id, channel);
    }
    // this.channel_map.clear();
    // parsedData.channels.map((channel) => {
    //   this.channel_map.set(channel.id, channel);
    // }); // X
    // this.channels = parsedData.channels;
    return true;
  }
  // Save hashtable into database!
  async saveUsersAndChannels(): Promise<boolean> {
    const channel_list: Channel[] = [];
    const user_list: User[] = [];
    Object.entries(this.hashtableChannel.hashtable).forEach(([hash, innerObject]) => {
      for (const [key, value] of Object.entries(innerObject)) {
        const actual_channel = this.hashtableChannel.search(key) as Channel;
        channel_list.push(actual_channel);
      }
    });
    Object.entries(this.hashtableClient.hashtable).forEach(([hash, innerObject]) => {
      for (const [key, value] of Object.entries(innerObject)) {
        const actual_user = this.hashtableClient.search(key) as User;
        user_list.push(actual_user);
      }
    });
    return new Promise((resolve, reject) => {
      const data: DatabaseClientsChannels = { clients: user_list, channels: channel_list };
      writeFile(this.database_clients_channels, JSON.stringify(data, null, 2), 'utf8', (err) => {
        if (err) {
          reject(err);
        } else {
          resolve(true);
        }
      });
    });
  }

  /**
   * loads (maximum) count most recent messages from a channel out of the database file and returns them
   * @param channel
   * @param count: number of messages, count = -1 returns ALL messages
   * @returns Message[] or undefined if not valid
   */
  async loadMessagesFrom(channel: ChannelId, count: number): Promise<Message[] | undefined> {
    await this.storeMessages(channel, 0);
    if (!existsSync(this.database_messages + '/' + channel + '.json')) {
      return undefined;
    }
    // if (!this.channels.some((c) => c.id === channel)) {
    //   debug('channel does not exits');
    //   return undefined;
    // }
    if (this.hashtableChannel.search(channel) === undefined) {
      debug('channel does not exits');
      return undefined;
    }
    const data = readFileSync(this.database_messages + '/' + channel + '.json', 'utf-8');
    const parsedData = JSON.parse(data) as DatabaseMessages;
    if (count === -1) {
      return parsedData.messages;
    }
    return parsedData.messages.slice(count < parsedData.messages.length ? -count : 0);
  }

  /**
   * returns the messages in the buffer of channel (recent messages)
   * @param channel: channelId
   * @returns a message array with all the messages in the buffer (= recent messages)
   */

  async getRecentMessages(channel: ChannelId): Promise<Message[]> {
    return new Promise((resolve) => {
      if (this.messsages.has(channel)) resolve(this.messsages.get(channel) as Message[]);
      resolve([]);
    });
  }

  /**
   * stores messages of channel to database, keeps count messages in buffer
   * @param channel: id of channel
   * @param count: number of messages that remain in buffer, has to be less than the number of messages in the buffer
   * @returns boolean indicating if successful or not
   */

  async storeMessages(channel: ChannelId, count: number): Promise<boolean> {
    return new Promise((resolve, reject) => {
      // if (!this.channels.some((c) => c.id === channel)) {
      //   debug('channel does not exist');
      //   resolve(false);
      // }
      if (this.hashtableChannel.search(channel) === undefined) {
        debug('channel does not exits');
        resolve(false);
      }
      if (this.messsages.has(channel)) {
        const len = (this.messsages.get(channel) as Message[]).length;
        if (len < count) resolve(false);
        const msg = (this.messsages.get(channel) as Message[]).slice(0, len - count);
        this.messsages.set(channel, (this.messsages.get(channel) as Message[]).slice(len - count));
        //write msg to file
        const path = this.database_messages + '/' + channel + '.json';
        // Lock the message file
        Locks.getLock(path)
          .then((lock) => {
            // Turn the lock on or wait
            if (existsSync(path)) {
              readFile(path, 'utf8', (err, file) => {
                if (err) {
                  // Turn lock off
                  lock.releaseLock();
                  reject(err);
                }
                const database = JSON.parse(file) as DatabaseMessages;
                database.messages.push(...msg);
                writeFile(path, JSON.stringify(database, undefined, 2), (err) => {
                  if (err) {
                    // Turn lock off
                    lock.releaseLock();
                    reject(err);
                  }
                  // Turn lock off
                  lock.releaseLock();
                  resolve(true);
                });
              });
            } else {
              const database: DatabaseMessages = { messages: msg };
              writeFile(path, JSON.stringify(database, undefined, 2), (err) => {
                if (err) {
                  // Turn lock off
                  lock.releaseLock();
                  reject(err);
                }
                // Turn lock off
                lock.releaseLock();
                resolve(true);
              });
            }
          })
          .catch((error) => reject(error));
      } else {
        // Turn lock off
        resolve(false);
      }
    });
  }

  /**
   * stores all messages in buffer to files using storeMessages() function
   */
  async storeAllMessages() {
    for (const [hash, innerObject] of Object.entries(this.hashtableChannel.hashtable)) {
      for (const [key, value] of Object.entries(innerObject)) {
        const new_channel = this.hashtableChannel.search(key) as Channel;
        await this.storeMessages(new_channel.id, 0);
      }
    }
    // for (const channel of this.channels) {
    //   await this.storeMessages(channel.id, 0);
    // }
  }

  /**
   * adds a user to the database if not already present, user can't already be in a channel!
   * @param client
   * @returns boolean indicating success
   */
  addUser(client: User) {
    //user can't be in a channel already (user is new)
    if (client.channels.length !== 0) {
      debug('invalid user addition, already has channels');
      return false;
    }
    // if (this.users.some((u) => u.user === client.user)) {
    //   debug('user already present');
    //   return false;
    // }
    if (this.hashtableClient.search(client.user) !== undefined) {
      debug('user already present');
      return false;
    }
    // Add to list
    this.hashtableClient.add(client.user, client);
    // this.users.push(client);
    return true;
  }

  /**
   * adds a channel to the database if it doesn't exist already, users have to be present in the database (otherwise invalid)
   * @param channel; Channel object
   * @returns boolean indicating success
   */
  addChannel(channel: Channel): boolean {
    // if (this.channel_map.has(channel.id)) {
    //   debug('channel already exists');
    //   return false;
    // }
    if (this.hashtableChannel.search(channel.id) !== undefined) {
      debug('channel already exists');
      return false;
    }
    if (channel.messages.length !== 0 || channel.files.length !== 0) {
      debug('new channel can not have files or messages already');
      return false;
    }
    const users_channel = [];
    for (const userID of channel.users) {
      if (this.hashtableClient.search(userID) === undefined) {
        console.log('user in users array does not exist');
        return false;
      }
      const new_user = this.hashtableClient.search(userID) as User;
      // const new_user = this.users.find((client) => client.user === userID);
      users_channel.push(new_user);
    }
    for (const new_user of users_channel) {
      new_user.channels.push(channel.id);
      // this.users = this.users.filter((client) => client.user !== new_user.user);
      this.hashtableClient.add(new_user.user, new_user);
      // this.users.push(new_user);
    }
    this.hashtableChannel.add(channel.id, channel);
    // this.channels.push(channel);
    // this.channel_map.set(channel.id, channel);
    //X;
    return true;
  }
  /**
   * adds message to the database, channel must exist
   * @param message: Message object
   * @returns boolean indicating success
   */
  async addMessage(message: Message): Promise<boolean> {
    // if (!this.channel_map.has(message.channel)) {
    //   debug('channel already exists');
    //   return false;
    // } X
    // if (!this.channels.some((c) => c.id === message.channel)) {
    //   debug('channel does not exits');
    //   return false;
    // }
    if (this.hashtableChannel.search(message.channel) === undefined) {
      debug('channel does not exits');
      return false;
    }
    // if (this.channel_map.get(message.channel)?.messages.includes(message.M_id)) {
    //   debug('messsage with M_id already present in channel');
    // } X
    if (this.getChannel(message.channel)?.messages.includes(message.M_id)) {
      debug('messsage with M_id already present in channel');
    }
    // this.channel_map.get(message.channel)?.messages.push(message.M_id); //X
    this.getChannel(message.channel)?.messages.push(message.M_id);
    if (this.messsages.has(message.channel)) {
      this.messsages.get(message.channel)?.push(message);
    } else {
      this.messsages.set(message.channel, [message]);
    }
    if (Number(this.messsages.get(message.channel)?.length) >= MAX_BUFFER) {
      await this.storeMessages(message.channel, 0);
    }
    return true;
  }
  /**
   * adds file to database
   * @param id: id of File, has to be unique!
   * @param file: file data
   * @returns boolean indicating succes
   */

  async addFile(id: FileId, channelId: string, file: Uint8Array): Promise<boolean> {
    if (existsSync(this.database_files + '/' + id + '.bin')) return false;
    // if (!this.channel_map.has(channelId)) return false; X
    // if (!this.channels.some((c) => c.id === channelId)) return false;
    if (this.hashtableChannel.search(channelId) === undefined) {
      debug('Channel does not exist');
      return false;
    }
    await fsPromises.writeFile(this.database_files + '/' + id + '.bin', file);
    //add id to channel
    // for (const channel of this.channels) {
    //   if (channel.id === channelId) {
    //     channel.files.push(id);
    //     this.channel_map.set(channel.id, channel); // X
    //     return true;
    //   }
    // }
    const channel = this.hashtableChannel.search(channelId) as Channel;
    channel.files.push(id);
    return true;
    // debug('Channel does not exist');
    // return false;
  }

  // /*
  //  * Shortcuts for asynchronous file operations.
  //  */
  // async fileExistsAsync(path: string) {
  //   return promises
  //     .access(path, constants.F_OK)
  //     .then(() => true)
  //     .catch(() => false);
  // }
  // async writeFileAsync(path: string, data: string | Uint8Array) {
  //   return promises
  //     .writeFile(path, data)
  //     .then(() => true)
  //     .catch(() => false);
  // }
  // async deleteFileAsync(path: string) {
  //   return promises
  //     .unlink(path)
  //     .then(() => true)
  //     .catch(() => false);
  // }

  /**
   * Adds a key to the database. The key can not already exist.
   * @param userId an existing user
   * @param key
   * @param keyType 'public', 'private' or 'iv'
   * @returns true if the key was added, false otherwise
   */
  addKey(userId: UserId, key: string, keyType: string) {
    const keyPath = path.join(this.database_keys, userId + '_' + keyType);
    const keyExists = existsSync(keyPath);
    if (!['public', 'private', 'iv'].includes(keyType) || keyExists) {
      return false;
    }
    writeFileSync(keyPath, key);
    return true;
  }

  /**
   * removes a user from the database, also removes user from channels he/she is in
   * @param userID
   * @returns boolean indicating success
   */
  removeUser(userID: UserId): boolean {
    if (this.hashtableClient.search(userID) === undefined) {
      debug('Client not present');
      return false;
    }
    //filter for user and filter for all without user
    const filtered = this.hashtableClient.search(userID) as User;
    // const filtered = this.users.filter((user) => userID === user.user);
    const filtered_without_user: User[] = [];
    Object.entries(this.hashtableClient.hashtable).forEach(([hash, innerObject]) => {
      for (const [key, value] of Object.entries(innerObject)) {
        const actual_user = this.hashtableClient.search(key) as User;
        if (actual_user.user !== userID) {
          filtered_without_user.push(actual_user);
        }
      }
    });
    //const filtered_without_user = this.users.filter((user) => userID !== user.user);
    // if (filtered.length === 0) {
    //   debug('Client not present');
    //   return false;
    // }
    //filter the channels members
    const filtered_channels = new Array<Channel>();
    Object.entries(this.hashtableChannel.hashtable).forEach(([hash, innerObject]) => {
      for (const [key, value] of Object.entries(innerObject)) {
        const actual_channel = this.hashtableChannel.search(key) as Channel;
        if (filtered.channels.includes(actual_channel.id)) {
          const isEncrypted = actual_channel.isEncrypted;
          const new_channel: Channel = {
            name: actual_channel.name,
            id: actual_channel.id,
            users: actual_channel.users.filter((user) => user !== userID),
            messages: actual_channel.messages,
            files: actual_channel.files,
          };
          if (isEncrypted) {
            new_channel.isEncrypted = true;
          }
          //don't add empty channel
          if (new_channel.users.length !== 0) {
            filtered_channels.push(new_channel);
            // this.channel_map.set(channel.id, new_channel);
          } //X
        } else {
          filtered_channels.push(actual_channel);
          // this.channel_map.set(channel.id, channel); // X
        }
      }
    });
    // for (const channel of this.channels) {
    //   //if user was a member of this channel
    //   if (filtered.channels.includes(channel.id)) {
    //     const isEncrypted = channel.isEncrypted;
    //     const new_channel: Channel = {
    //       name: channel.name,
    //       id: channel.id,
    //       users: channel.users.filter((user) => user !== userID),
    //       messages: channel.messages,
    //       files: channel.files,
    //     };
    //     if (isEncrypted) {
    //       new_channel.isEncrypted = true;
    //     }
    //     //don't add empty channel
    //     if (new_channel.users.length !== 0) {
    //       filtered_channels.push(new_channel);
    //       this.channel_map.set(channel.id, new_channel);
    //     } //X
    //   } else {
    //     filtered_channels.push(channel);
    //     this.channel_map.set(channel.id, channel); // X
    //   }
    // }
    //remove from friends list of friends, and invites to other users, and friend requests to other users
    for (const user of filtered_without_user) {
      const index = filtered_without_user.findIndex((user) => user.user === userID);
      const new_user = user;
      new_user.friends = user.friends.filter((id) => id !== userID);
      new_user.invites = user.invites.filter((inv) => inv.user !== userID);
      new_user.friend_requests = user.friend_requests.filter((id) => id !== userID);
      filtered_without_user[index] = new_user;
    }
    this.hashtableChannel.clear_all();
    this.hashtableClient.clear_all();
    for (const channel of filtered_channels) {
      this.hashtableChannel.add(channel.id, channel);
    }
    // this.channels = filtered_channels;
    // this.channel_map.clear();
    // X;
    // for (const channel of this.channels) {
    //   this.channel_map.set(channel.id, channel);
    // } // X
    for (const user of filtered_without_user) {
      this.hashtableClient.add(user.user, user);
    }
    // this.users = filtered_without_user;
    // remove user keys
    // TODO: async
    for (const keyType of ['public', 'private', 'iv']) {
      const keyPath = path.join(this.database_keys, userID + '_' + keyType);
      if (existsSync(keyPath)) {
        unlinkSync(keyPath);
      }
    }
    return true;
  }

  /**
   * removes a message from the database in a specific channel
   * @param message: messageId
   * @param channel: ChannelId
   * @returns a boolean indicating success
   */

  async removeMessage(message: MessageId, channel: ChannelId): Promise<boolean> {
    return new Promise((resolve, reject) => {
      // if (!this.channel_map.has(channel)) {
      //   debug('channel does not exist');
      //   resolve(false);
      // } X
      // if (!this.channels.some((c) => c.id === channel)) {
      //   debug('channel does not exist');
      //   resolve(false);
      // }
      if (this.hashtableChannel.search(channel) === undefined) {
        debug('channel does not exist');
        resolve(false);
      } else {
        // Check if in recent messages
        const recentMessages = this.messsages.get(channel);
        if (recentMessages && recentMessages.some((m) => m.M_id === message)) {
          this.messsages.set(
            channel,
            recentMessages.filter((m) => m.M_id !== message),
          );
          resolve(true);
        } else {
          // Check if in file
          const filePath = this.database_messages + '/' + channel + '.json';
          if (existsSync(filePath)) {
            // Lock!
            readFile(filePath, 'utf8', (err, current_file) => {
              if (err) {
                reject(err);
              } else {
                const current_database = JSON.parse(current_file) as DatabaseMessages;
                const len = current_database.messages.length;
                // Filter out messages with the same id as input
                current_database.messages = current_database.messages.filter((msg) => msg.M_id !== message);
                // If there were messages with the same id, write the filtered result to the file
                if (len !== current_database.messages.length) {
                  writeFile(filePath, JSON.stringify(current_database, undefined, 2), (err) => {
                    if (err) {
                      reject(err);
                    } else {
                      resolve(true);
                    }
                  });
                } else {
                  resolve(false);
                }
              }
            });
          } else {
            resolve(false);
          }
        }
      }
    });
  }

  /**
   * removes a channel from the database, also deletes its messages and its files
   * @param channel: channelID
   * @returns boolean indicating success
   */

  async removeChannel(channel: ChannelId): Promise<boolean> {
    return new Promise((resolve, reject) => {
      // if (!this.channel_map.has(channel)) {
      //   debug('Channel does not exist');
      //   resolve(false);
      // } X
      // if (!this.channels.some((existingChannel) => existingChannel.id === channel)) {
      //   debug('Channel does not exist');
      //   resolve(false);
      // }
      if (this.hashtableChannel.search(channel) === undefined) {
        debug('Channel does not exist');
        resolve(false);
      }
      // for (const chan of this.channels) {
      //   if (chan.id === channel) {
      //     const indexOfChannel = this.channels.indexOf(chan);
      //     this.channels.splice(indexOfChannel);
      //     //remove channel id from its users
      //     for (const user of chan.users) {
      //       const new_user = this.users.filter((client) => client.user === user)[0];
      //       if (new_user === undefined) {
      //         resolve(false);
      //         return;
      //       }
      //       new_user.channels = new_user.channels.filter((c) => c !== channel);
      //       new_user.invites = new_user.invites.filter((inv) => inv.channel !== chan.id);
      //       this.users = this.users.filter((client) => client.user !== user);
      //       this.users.push(new_user);
      //     }
      //     //remove messages
      //     if (existsSync(this.database_messages + '/' + chan.id + '.json'))
      //       unlink(this.database_messages + '/' + chan.id + '.json', (err) => {
      //         if (err) {
      //           reject(err);
      //         }
      //       });
      //     //remove files
      //     for (const fileID of chan.files) {
      //       this.removeFile(fileID);
      //     }
      //     //write to db file
      //     this.saveUsersAndChannels()
      //       .then(() => {})
      //       .catch((error) => {
      //         reject(error);
      //       });
      //     resolve(true);
      //   }
      // }
      const chan = this.hashtableChannel.search(channel) as Channel;
      this.hashtableChannel.remove(chan.id);
      //remove channel id from its users
      for (const user of chan.users) {
        const new_user = this.hashtableClient.search(user) as User;
        // const new_user = this.users.filter((client) => client.user === user)[0];
        if (new_user === undefined) {
          resolve(false);
          return;
        }
        new_user.channels = new_user.channels.filter((c) => c !== channel);
        new_user.invites = new_user.invites.filter((inv) => inv.channel !== chan.id);
        this.hashtableClient.remove(user);
        this.hashtableClient.add(new_user.user, new_user);
      }
      //remove messages
      if (existsSync(this.database_messages + '/' + chan.id + '.json'))
        unlink(this.database_messages + '/' + chan.id + '.json', (err) => {
          if (err) {
            reject(err);
          }
        });
      //remove files
      for (const fileID of chan.files) {
        this.removeFile(fileID);
      }
      //write to db file
      this.saveUsersAndChannels()
        .then(() => {})
        .catch((error) => {
          reject(error);
        });
      resolve(true);

      resolve(false);
    });
  }

  /**
   * removes file from database
   * @param id
   * @returns boolean indicating succes
   */
  removeFile(id: FileId) {
    if (!existsSync(this.database_files + '/' + id + '.bin')) return false;
    //remove file from channels
    Object.entries(this.hashtableChannel.hashtable).forEach(([hash, innerObject]) => {
      for (const [key, value] of Object.entries(innerObject)) {
        const actual_channel = this.hashtableChannel.search(key) as Channel;
        this.hashtableChannel.remove(key);
        actual_channel.files = actual_channel.files.filter((f) => f !== id);
        this.hashtableChannel.add(actual_channel.id, actual_channel);
      }
    });
    // for (const channel of this.channels) {
    //   channel.files = channel.files.filter((f) => f !== id);
    // }
    //remove file itself
    unlinkSync(this.database_files + '/' + id + '.bin');
    return true;
  }

  /**
   * Removes an existing key from the database.
   * @param userId an existing user
   * @param keyType 'public', 'private' or 'iv'
   * @returns true if the key was removed, false otherwise
   */
  removeKey(userId: UserId, keyType: string): boolean {
    const keyPath = path.join(this.database_keys, userId + '_' + keyType);
    const keyExists = existsSync(keyPath);
    if (!['public', 'private', 'iv'].includes(keyType) || !keyExists) {
      return false;
    }
    unlinkSync(keyPath);
    return true;
  }

  /**
   * updates a User in the database, keeping consistency is job of the caller!
   * @param client: User with updated fields (except id)
   */
  updateUser(client: User) {
    // Read file
    if (this.hashtableClient.search(client.user) === undefined) {
      debug('User not present');
      return false;
    }
    this.hashtableClient.remove(client.user);
    this.hashtableClient.add(client.user, client);
    return true;
    // for (let i = 0; i < this.users.length; i++) {
    //   if (this.users[i]?.user === client.user) {
    //     this.users[i] = client;
    //     return;
    //   }
    // }
  }

  /**
   * update channel in the database, keeping consistency is job of the caller!
   * @param channel : channel with updated fields (except id)
   */
  updateChannel(channel: Channel): boolean {
    // this.channel_map.forEach((values, keys) => {
    //   if (keys === channel.id) {
    //     this.channel_map.set(keys, channel);
    //     return;
    //   }
    // }); // X
    // for (let i = 0; i < this.channels.length; i++) {
    //   if (this.channels[i]?.id === channel.id) {
    //     this.channels[i] = channel;
    //     return;
    //   }
    // }
    // debug('Channel does not exist');
    if (this.hashtableChannel.search(channel.id) === undefined) {
      debug('User not present');
      return false;
    }
    this.hashtableChannel.remove(channel.id);
    this.hashtableChannel.add(channel.id, channel);
    return true;
  }
  /**
   * gets message in database
   * @param messageid
   * @returns message | undefined
   */

  async getMessage(message: MessageId, channel: ChannelId): Promise<Message | undefined> {
    return new Promise((resolve, reject) => {
      // if(!this.channel_map.has(channel)) {
      //   debug('channel does not exist');
      //   resolve(undefined);
      // } X
      // if (!this.channels.some((c) => c.id === channel)) {
      //   debug('channel does not exist');
      //   resolve(undefined);
      // }
      if (this.hashtableChannel.search(channel) === undefined) {
        debug('channel does not exist');
        resolve(undefined);
      } else {
        // Check if in recent messages
        const recentMessages = this.messsages.get(channel);
        if (recentMessages && recentMessages.some((m) => m.M_id === message)) {
          resolve(recentMessages.filter((m) => m.M_id === message)[0]);
        } else {
          // Check if in file
          const filePath = this.database_messages + '/' + channel + '.json';
          if (existsSync(filePath)) {
            readFile(filePath, 'utf8', (err, current_file) => {
              if (err) {
                reject(err);
              } else {
                const current_database = JSON.parse(current_file) as DatabaseMessages;
                // Filter out messages with the same id as input
                const foundMessage = current_database.messages.find((msg) => msg.M_id === message);
                resolve(foundMessage);
              }
            });
          } else {
            resolve(undefined);
          }
        }
      }
    });
  }

  /**
   * get a user from the database
   * @param userid
   * @returns User | undefined
   */
  getUser(userid: UserId): User | undefined {
    // Read file
    // User present check
    if (this.hashtableClient.search(userid) === undefined) {
      debug('User not present');
      return undefined;
    }
    return this.hashtableClient.search(userid) as User;
    // for (const user of this.users) {
    //   if (user.user === userid) {
    //     // return user
    //     return user;
    //   }
    // }
    // debug('User not present');
    // return undefined;
  }

  /**
   * get a channel from the database
   * @param channelid
   * @returns channel | undefined
   */
  getChannel(channelid: ChannelId): Channel | undefined {
    if (this.hashtableChannel.search(channelid) === undefined) {
      debug('Channel was not found');
      return undefined;
    }
    return this.hashtableChannel.search(channelid) as Channel;
    // if (this.channel_map.get(channelid) !== undefined) return this.channel_map.get(channelid); // X
    // for (const channel of this.channels) {
    //   if (channel.id === channelid) {
    //     return channel;
    //   }
    // }
    // debug('Channel was not found');
    // return undefined;
  }

  /**
   * get all public keys from users in a channel in a map with user id as key and the public key as value
   * @param users
   * @returns Map<string, string>
   */
  getPublicKeysFromUsers(users: string[]): Map<string, string> | undefined {
    if (users === undefined) {
      return undefined;
    }
    const publicKeys = new Map<string, string>();
    for (const user of users) {
      const client = this.getUser(user);
      if (client === undefined) {
        return undefined;
      }
      const publicKey = this.getKey(client.user, 'public');
      if (publicKey === undefined) {
        return undefined;
      }
      publicKeys.set(client.user, publicKey);
    }
    return publicKeys;
  }

  /**
   * gets file data
   * @param id
   * @returns file if it exists, undefined otherwise
   */

  async getFile(id: FileId): Promise<Buffer | undefined> {
    return new Promise((resolve, reject) => {
      if (existsSync(this.database_files + '/' + id + '.bin')) {
        readFile(this.database_files + '/' + id + '.bin', (err, data) => {
          if (err) {
            reject(err);
          } else {
            resolve(Buffer.from(data));
          }
        });
      } else {
        resolve(undefined);
      }
    });
  }

  /**
   * Gets an existing key from the database.
   * @param userId an existing user
   * @param keyType 'public', 'private' or 'iv'
   * @returns the key if it exists, undefined otherwise
   */
  getKey(userId: UserId, keyType: string): string | undefined {
    const keyPath = path.join(this.database_keys, userId + '_' + keyType);
    const keyExists = existsSync(keyPath);
    if (!['public', 'private', 'iv'].includes(keyType) || !keyExists) {
      return undefined;
    }
    return readFileSync(keyPath, 'utf-8');
  }

  /**
   * get Users with a specific nickname (not unique)
   * @param user_name: nickname
   * @returns array with Users
   */
  getUsersWithUsername(user_name: UserNick): User[] {
    const result: User[] = [];
    Object.entries(this.hashtableClient.hashtable).forEach(([hash, innerObject]) => {
      for (const [key, value] of Object.entries(innerObject)) {
        const actual_user = this.hashtableClient.search(key) as User;
        if (actual_user.username && actual_user.username.toLowerCase() === user_name.toLowerCase())
          result.push(actual_user);
      }
    });
    // const result: User[] = [];
    // for (const user of this.users) {
    //   if (user.username && user.username.toLowerCase() === user_name.toLowerCase()) result.push(user);
    // }
    return result;
  }

  /**
   * get Channels with a specific name (not unique)
   * @param channel_name
   * @returns Array with channels
   */
  getChannelsWithName(channel_name: ChannelName): Channel[] {
    // X
    const result: Channel[] = [];
    Object.entries(this.hashtableChannel.hashtable).forEach(([hash, innerObject]) => {
      for (const [key, value] of Object.entries(innerObject)) {
        const actual_channel = this.hashtableChannel.search(key) as Channel;
        if (actual_channel.name.toLowerCase() === channel_name.toLowerCase()) result.push(actual_channel);
      }
    });
    // for (const channel of this.channels) {
    //   if (channel.name.toLowerCase() === channel_name.toLowerCase()) result.push(channel);
    // }
    return result;
  }

  /**
   * get channels with users with nicknames of input
   * @param users_names : list of user nicknames
   * @returns array of channels with users with user with these nicknames
   */
  getChannelsWithUsers(users_names: UserNick[]): Channel[] {
    let users: User[] = [];
    for (const name of users_names) {
      users = users.concat(...this.getUsersWithUsername(name));
    }
    const result: Channel[] = [];
    if (users.length === 0) return result;
    Object.entries(this.hashtableChannel.hashtable).forEach(([hash, innerObject]) => {
      for (const [key, value] of Object.entries(innerObject)) {
        const actual_channel = this.hashtableChannel.search(key) as Channel;
        if (users.every((user) => actual_channel.users.includes(user.user))) result.push(actual_channel);
      }
    });
    // for (const channel of this.channels) {
    //   if (users.every((user) => channel.users.includes(user.user))) result.push(channel);
    // }
    return result;
  }

  /**
   * adds user to channel
   * @param user: id
   * @param channel: id
   */
  joinChannel(user: UserId, channel: ChannelId) {
    if (this.hashtableChannel.search(channel) === undefined) {
      debug('Channel does not exist');
      return;
    }
    if (this.hashtableClient.search(user) === undefined) {
      debug('User does not exist');
      return;
    }
    const chan = this.hashtableChannel.search(channel) as Channel;
    const client = this.hashtableClient.search(user) as User;
    if (chan.users.includes(user) || client.channels.includes(channel)) return;
    chan.users.push(user);
    client.channels.push(channel);
    return;
    // for (const chan of this.channels) {
    //   if (chan.id === channel) {
    //     for (const client of this.users) {
    //       if (client.user === user) {
    //         //check if already present
    //         if (chan.users.includes(user) || client.channels.includes(channel)) return;
    //         chan.users.push(user);
    //         this.channel_map.set(chan.id, chan);
    //         // X;
    //         client.channels.push(channel);
    //         return;
    //       }
    //     }
    //     debug('user does not exist');
    //     return;
    //   }
    // }
    // debug('Channel does not exist');
    // return;
  }

  /**
   * removes user from channel, if channel is then empty removes channel
   * @param user: id
   * @param channel: id
   */
  async leaveChannel(user: UserId, channel: ChannelId) {
    if (this.hashtableChannel.search(channel) === undefined) {
      debug('Channel does not exist');
      return;
    }
    if (this.hashtableClient.search(user) === undefined) {
      debug('User does not exist');
      return;
    }
    const chan = this.hashtableChannel.search(channel) as Channel;
    chan.users = chan.users.filter((usr) => usr !== user);
    //remove if channel is empty
    if (chan.users.length === 0) await this.removeChannel(chan.id);
    //remove channel id from user
    const client = this.hashtableClient.search(user) as User;
    client.channels = client.channels.filter((c) => c !== channel);
    return;
    // for (const chan of this.channels) {
    //   if (chan.id === channel) {
    //     chan.users = chan.users.filter((usr) => usr !== user);
    //     //remove if channel is empty
    //     if (chan.users.length === 0) await this.removeChannel(chan.id);
    //     //remove channel id from user
    //     for (const client of this.users) {
    //       if (client.user === user) {
    //         client.channels = client.channels.filter((c) => c !== channel);
    //         return;
    //       }
    //     }
    //     // this.channel_map.forEach((values, keys) => {
    //     //   if (keys !== channel) {
    //     //     this.channel_map.delete(keys);
    //     //   }
    //     // }); X
    //     debug('user does not exist');
    //     return;
    //   }
    // }
    // debug('Channel does not exist');
    // return;
  }

  /**
   * (helper function) delete an inactive user from a channel
   * @param dataParsed
   * @param channelID
   * @param userID : ID of inactive user
   */
  deleteInactiveUserFromChannel(dataParsed: DatabaseClientsChannels, channelID: string, userID: string): void {
    for (const channel of dataParsed.channels) {
      if (channelID === channel.id) {
        for (const channelUserID of channel.users) {
          if (userID === channelUserID) {
            const indexOfChannelUserId = channel.users.indexOf(channelUserID);
            channel.users.splice(indexOfChannelUserId);
          }
        }
      }
    }
  }

  /**
   * deletes inactive users and channels from the database
   * @param online_users: id's of users that are currently online
   */

  databasePurge(online_users: UserId[]) {
    const channel_list: Channel[] = [];
    const user_list: User[] = [];
    Object.entries(this.hashtableChannel.hashtable).forEach(([hash, innerObject]) => {
      for (const [key, value] of Object.entries(innerObject)) {
        const actual_channel = this.hashtableChannel.search(key) as Channel;
        channel_list.push(actual_channel);
      }
    });
    Object.entries(this.hashtableClient.hashtable).forEach(([hash, innerObject]) => {
      for (const [key, value] of Object.entries(innerObject)) {
        const actual_user = this.hashtableClient.search(key) as User;
        user_list.push(actual_user);
      }
    });
    const parsedData: DatabaseClientsChannels = { channels: channel_list, clients: user_list };
    for (const client of parsedData.clients) {
      //check if currently online
      if (online_users.includes(client.user)) {
        break;
      }
      const last_seen_date = new Date(client.last_seen);
      const last_seen_time = last_seen_date.getTime();
      const currTime = new Date().getTime();
      if (currTime - last_seen_time >= PURGE_TIME) {
        for (const channelID of client.channels) {
          this.deleteInactiveUserFromChannel(parsedData, channelID, client.user);
        }
        // use the removeUser function
        const indexOfClient = parsedData.clients.indexOf(client);
        parsedData.clients.splice(indexOfClient);
        for (const user of parsedData.clients) {
          user.friends = user.friends.filter((id) => id !== client.user);
          user.invites = user.invites.filter((inv) => inv.user !== client.user);
          user.friend_requests = user.friend_requests.filter((id) => id !== client.user);
        }
      }
    }
    // delete inactive channel (i.e channels without any users)
    for (const channel of parsedData.channels) {
      if (channel.users.length === 0) {
        if (existsSync(this.database_messages + '/' + channel.id + '.json'))
          unlinkSync(this.database_messages + '/' + channel.id + '.json');
        for (const file of channel.files) {
          this.removeFile(file);
        }
        // remove the inactive channel
        const indexOfChannel = parsedData.channels.indexOf(channel);
        parsedData.channels.splice(indexOfChannel);
        for (const user of parsedData.clients) {
          user.channels = user.channels.filter((c) => c !== channel.id);
          user.invites = user.invites.filter((inv) => inv.channel !== channel.id);
        }
      }
    }
    writeFileSync(this.database_clients_channels, JSON.stringify(parsedData, null, 2), 'utf-8');
    this.loadUsersAndChannels();
    return;
  }
}
