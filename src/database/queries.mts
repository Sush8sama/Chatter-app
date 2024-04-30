//@authors Kobe Raspoet, Abtin Mojarad, Yusuf Taskiran
import path, { resolve } from 'path';

import type { User, Channel, Message, DatabaseClientsChannels } from './interfaces.mjs';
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
  statSync,
} from 'fs';
import { debug, error } from 'console';
import { sendPurgeNotification } from '../send-mail/send-mail.mjs';
import { Locks } from './locks.mjs';
import { calculateHash } from './index.mjs';
import type { M } from 'vitest/dist/reporters-5f784f42.js';

//1 year in ms
const PURGE_TIME = 365 * 24 * 60 * 60 * 1000;
// 31 days less than purge time
const WARN_TIME = PURGE_TIME - 31 * 24 * 60 * 60 * 1000;
const MAX_BUFFER = 10;
let i = -1;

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
  users: User[];
  channels: Channel[];
  //messages
  // messsages = new Map<ChannelId, Message[]>();
  //hashtable
  messages = new Map<ChannelId, Map<string, Message>>(); // OOK Hashtable voor channel???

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

    this.users = [];
    this.channels = [];
  }

  /**
   * loads user and channels data from database files to local
   */

  loadUsersAndChannels(): boolean {
    const data = readFileSync(this.database_clients_channels, 'utf8');
    const parsedData = JSON.parse(data) as DatabaseClientsChannels;
    this.users = parsedData.clients;
    this.channels = parsedData.channels;
    return true;
  }

  // async saveUsersAndChannels(): Promise<boolean> {
  //   return new Promise((resolve, reject) => {
  //     const data: DatabaseClientsChannels = { clients: this.users, channels: this.channels };
  //     writeFile(this.database_clients_channels, JSON.stringify(data, null, 2), 'utf8', (err) => {
  //       if (err) {
  //         reject(err);
  //       } else {
  //         resolve(true);
  //       }
  //     });
  //   });
  // }
  // async saveUsersAndChannels(): Promise<boolean> {
  //   const data: DatabaseClientsChannels = { clients: this.users, channels: this.channels };
  //   writeFileSync(this.database_clients_channels, JSON.stringify(data, null, 2), 'utf8');
  //   return Promise.resolve(true);
  // }

  async saveUsersAndChannels(): Promise<boolean> {
    return new Promise((resolve, reject) => {
      const data: DatabaseClientsChannels = { clients: this.users, channels: this.channels };
      Locks.getLock(this.database_clients_channels)
        .then((lock) => {
          writeFile(this.database_clients_channels, JSON.stringify(data, null, 2), 'utf8', (err) => {
            if (err) {
              lock.releaseLock();
              reject(err);
            } else {
              lock.releaseLock();
              resolve(true);
            }
          });
        })
        .catch((error) => reject(error));
    });
  }

  /**
   * loads all messages from a channel out of the database file and returns them
   * @param channel
   * @returns Message[] or undefined if not valid
   */
  async loadMessagesFrom(channel: ChannelId): Promise<Message[] | undefined> {
    await this.storeMessages(channel, 0);
    if (!existsSync(this.database_messages + '/' + channel + '.json')) {
      return undefined;
    }
    if (!this.channels.some((c) => c.id === channel)) {
      debug('channel does not exist');
      return undefined;
    }
    // Niet op volgorde !!!
    const data = readFileSync(this.database_messages + '/' + channel + '.json', 'utf-8');

    // console.log('Data: ', data);
    const parsedData = JSON.parse(data) as Array<[string, Message]>;
    // console.log('Parsed Data: ', parsedData);

    const database = new Map(parsedData);

    // console.log('Database: ', database);
    // for (const [key, value] of parsedData.entries()) {
    //   parsedData.set(Number(key), value);
    // }
    return Array.from(database.values());
  }

  async loadMessageMapFrom(channel: ChannelId): Promise<Map<string, Message> | undefined> {
    await this.storeMessages(channel, 0);
    if (!existsSync(this.database_messages + '/' + channel + '.json')) {
      return undefined;
    }
    if (!this.channels.some((c) => c.id === channel)) {
      debug('channel does not exist');
      return undefined;
    }
    // Niet op volgorde !!!
    const data = readFileSync(this.database_messages + '/' + channel + '.json', 'utf-8');

    // console.log('Data: ', data);
    const parsedData = JSON.parse(data) as Array<[string, Message]>;
    // console.log('Parsed Data: ', parsedData);

    const database = new Map(parsedData);
    return database;
  }

  /**
   * returns the messages in the buffer of channel (recent messages)
   * @param channel: channelId
   * @returns a message array with all the messages in the buffer (= recent messages)
   */

  async getRecentMessages(channel: ChannelId): Promise<Message[]> {
    return new Promise((resolve) => {
      const messagesForChannel = this.messages.get(channel);
      if (messagesForChannel) {
        resolve(Array.from(messagesForChannel.values()));
      } else {
        resolve([]);
      }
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
      i++;
      if (!this.channels.some((c) => c.id === channel)) {
        debug('channel does not exist');
        resolve(false);
      }
      if (this.messages.has(channel)) {
        if (this.messages.get(channel) === undefined) {
          debug('channel does not exist');
          resolve(false);
        }
        const hashtable = this.messages.get(channel) as Map<string, Message>;
        if (Array.from(hashtable.values()) === undefined) {
          debug('channel does not have messages');
          resolve(false);
        }

        if (Array.from(hashtable.keys()) === undefined) {
          debug('channel does not have messages');
          resolve(false);
        }
        // actual messages in buffer
        const msg_list = Array.from(hashtable.values());
        // msg_list is altijd in volgorde!!!
        // actual keys in buffer
        const key_list = Array.from(hashtable.keys());
        if (this.messages.size < count) resolve(false);
        const new_keys = key_list.slice(0, key_list.length - count);
        // new_values is altijd in volgorde!!!
        const new_values = msg_list.slice(0, key_list.length - count);

        // delete entries from buffer
        for (const key of new_keys) {
          hashtable.delete(key);
        }
        this.messages.set(channel, hashtable);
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

                // Niet op volgorde!!!
                const parsedData = JSON.parse(file) as Array<[string, Message]>;
                // console.log('parsedData: ', i, parsedData);

                // const database = new Map(parsedData);

                // for (let i = 0; i < new_values.length; i++) {
                //   database.set(String(new_keys[i]), new_values[i] as Message);
                //   // console.log('db: ', i, database);
                // }

                for (let i = 0; i < new_values.length; i++) {
                  parsedData.push([String(new_keys[i]), new_values[i] as Message]);
                  // console.log('db: ', i, database);
                }

                // DATABASE IS IN VOLGORDE
                // const mapAsArray = Array.from(database.entries());

                const json = JSON.stringify(parsedData, null, 2);

                writeFile(path, json, (err) => {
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
              const database: Map<string, Message> = new Map<string, Message>();
              for (let i = 0; i < new_keys.length, i++; ) {
                database.set(new_keys[i] as string, new_values[i] as Message);
              }
              const array_db = Array.from(database.entries());

              writeFile(path, JSON.stringify(array_db, undefined, 2), (err) => {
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

  // async storeMessages(channel: ChannelId, count: number): Promise<boolean | undefined> {
  //   return new Promise((resolve, reject) => {
  //     if (!this.channels.some((c) => c.id === channel)) {
  //       debug('channel does not exist');
  //       resolve(false);
  //       return;
  //     }
  //     if (this.messsages.has(channel)) {
  //       const len = (this.messsages.get(channel) as Message[]).length;
  //       if (len < count) {
  //         resolve(false);
  //         return;
  //       }
  //       const msg = (this.messsages.get(channel) as Message[]).slice(0, len - count);
  //       this.messsages.set(channel, (this.messsages.get(channel) as Message[]).slice(len - count));
  //       //write msg to file
  //       const path = this.database_messages + '/' + channel + '.json';
  //       lockfile
  //         .lock(path)
  //         .then((release) => {
  //           if (existsSync(path)) {
  //             readFile(path, 'utf8', (err, file) => {
  //               if (err) {
  //                 reject(err);
  //                 return;
  //               }
  //               const database = JSON.parse(file) as DatabaseMessages;
  //               database.messages.push(...msg);
  //               writeFile(path, JSON.stringify(database, undefined, 2), (err) => {
  //                 if (err) {
  //                   reject(err);
  //                   return;
  //                 }
  //               });
  //               resolve(true);
  //             });
  //           } else {
  //             const database: DatabaseMessages = { messages: msg };
  //             writeFile(path, JSON.stringify(database, undefined, 2), (err) => {
  //               if (err) {
  //                 reject(err);
  //                 return;
  //               }
  //               resolve(true);
  //             });
  //           }
  //           return release();
  //         })
  //         .catch((e) => {
  //           console.error(e);
  //           return;
  //         });
  //     }
  //   });
  // }

  /**
   * stores all messages in buffer to files using storeMessages() function
   */
  async storeAllMessages() {
    for (const channel of this.channels) {
      await this.storeMessages(channel.id, 0);
    }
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
    if (this.users.some((u) => u.user === client.user)) {
      debug('user already present');
      return false;
    }
    // Add to list
    this.users.push(client);
    return true;
  }

  /**
   * adds a channel to the database if it doesn't exist already, users have to be present in the database (otherwise invalid)
   * @param channel; Channel object
   * @returns boolean indicating success
   */
  addChannel(channel: Channel): boolean {
    if (this.channels.some((c) => c.id === channel.id)) {
      debug('channel already exists');
      return false;
    }
    if (channel.messages.length !== 0 || channel.files.length !== 0) {
      debug('new channel can not have files or messages already');
      return false;
    }
    const users_channel = [];
    for (const userID of channel.users) {
      const new_user = this.users.find((client) => client.user === userID);
      if (new_user === undefined) {
        console.log('user in users array does not exist');
        return false;
      }
      users_channel.push(new_user);
    }
    for (const new_user of users_channel) {
      new_user.channels.push(channel.id);
      this.users = this.users.filter((client) => client.user !== new_user.user);
      this.users.push(new_user);
    }

    this.channels.push(channel);
    return true;
  }
  /**
   * adds message to the database, channel must exist
   * @param message: Message object
   * @returns boolean indicating success
   */
  async addMessage(message: Message): Promise<boolean> {
    if (!this.channels.some((c) => c.id === message.channel)) {
      debug('channel does not exist');
      return false;
    }
    if (this.getChannel(message.channel)?.messages.includes(message.M_id)) {
      debug('messsage with M_id already present in channel');
    }
    this.getChannel(message.channel)?.messages.push(message.M_id);

    if (this.messages.has(message.channel)) {
      if (message.time)
        this.messages.get(message.channel)?.set(String(new Date(message.time.replace(',', ' ')).getTime()), message);
    } else {
      const new_map = new Map<string, Message>();
      new_map.set(message.time, message);
      this.messages.set(message.channel, new_map);
    }
    if (Number(this.messages.get(message.channel)?.size) >= MAX_BUFFER) {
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
    if (!this.channels.some((c) => c.id === channelId)) return false;
    await fsPromises.writeFile(this.database_files + '/' + id + '.bin', file);
    //add id to channel
    for (const channel of this.channels) {
      if (channel.id === channelId) {
        channel.files.push(id);
        return true;
      }
    }
    debug('Channel does not exist');
    return false;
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
    //filter for user and filter for all without user
    const filtered = this.users.filter((user) => userID === user.user);
    const filtered_without_user = this.users.filter((user) => userID !== user.user);
    if (filtered.length === 0) {
      debug('Client not present');
      return false;
    }
    //filter the channels members
    const filtered_channels = new Array<Channel>();
    for (const channel of this.channels) {
      //if user was a member of this channel
      if (filtered[0]!.channels.includes(channel.id)) {
        const isEncrypted = channel.isEncrypted;
        const new_channel: Channel = {
          name: channel.name,
          id: channel.id,
          users: channel.users.filter((user) => user !== userID),
          messages: channel.messages,
          files: channel.files,
        };
        if (isEncrypted) {
          new_channel.isEncrypted = true;
        }
        //don't add empty channel
        if (new_channel.users.length !== 0) filtered_channels.push(new_channel);
      } else {
        filtered_channels.push(channel);
      }
    }
    //remove from friends list of friends, and invites to other users, and friend requests to other users
    for (const user of filtered_without_user) {
      const index = filtered_without_user.findIndex((user) => user.user === userID);
      const new_user = user;
      new_user.friends = user.friends.filter((id) => id !== userID);
      new_user.invites = user.invites.filter((inv) => inv.user !== userID);
      new_user.friend_requests = user.friend_requests.filter((id) => id !== userID);
      filtered_without_user[index] = new_user;
    }
    this.channels = filtered_channels;
    this.users = filtered_without_user;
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
      if (!this.channels.some((c) => c.id === channel)) {
        debug('channel does not exist');
        resolve(false);
      } else {
        // Check if in recent messages
        const recentMessages = this.messages.get(channel);

        if (recentMessages && Array.from(recentMessages.values()).some((m) => m.M_id === message)) {
          for (const [key, value] of recentMessages.entries()) {
            if (value.M_id === message) {
              recentMessages.delete(key);
              break;
            }
          }
          this.messages.set(channel, recentMessages);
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
                const current_database = JSON.parse(current_file) as Array<[string, Message]>;
                const database = new Map(current_database);

                const len = database.size;
                // Filter out messages with the same id as input
                for (const [key, value] of database.entries()) {
                  if (value.M_id === message) {
                    database.delete(key);
                    break;
                  }
                }

                // If there were messages with the same id, write the filtered result to the file
                if (len !== database.size) {
                  const mapAsArray = Array.from(database.entries());
                  const json = JSON.stringify(mapAsArray, null, 2);
                  writeFile(filePath, `${json}`, (err) => {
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
      if (!this.channels.some((existingChannel) => existingChannel.id === channel)) {
        debug('Channel does not exist');
        resolve(false);
      }
      for (const chan of this.channels) {
        if (chan.id === channel) {
          const indexOfChannel = this.channels.indexOf(chan);
          this.channels.splice(indexOfChannel);
          //remove channel id from its users
          for (const user of chan.users) {
            const new_user = this.users.filter((client) => client.user === user)[0];
            if (new_user === undefined) {
              resolve(false);
              return;
            }
            new_user.channels = new_user.channels.filter((c) => c !== channel);
            new_user.invites = new_user.invites.filter((inv) => inv.channel !== chan.id);
            this.users = this.users.filter((client) => client.user !== user);
            this.users.push(new_user);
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
        }
      }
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
    for (const channel of this.channels) {
      channel.files = channel.files.filter((f) => f !== id);
    }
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

    for (let i = 0; i < this.users.length; i++) {
      if (this.users[i]?.user === client.user) {
        this.users[i] = client;
        return;
      }
    }

    console.log('User not present');
  }

  /**
   * update channel in the database, keeping consistency is job of the caller!
   * @param channel : channel with updated fields (except id)
   */
  updateChannel(channel: Channel): void {
    for (let i = 0; i < this.channels.length; i++) {
      if (this.channels[i]?.id === channel.id) {
        this.channels[i] = channel;
        return;
      }
    }
    debug('Channel does not exist');
  }
  /**
   * gets message in database
   * @param messageid
   * @returns message | undefined
   */

  async getMessage(message: MessageId, channel: ChannelId): Promise<Message | undefined> {
    return new Promise((resolve, reject) => {
      if (!this.channels.some((c) => c.id === channel)) {
        debug('channel does not exist');
        resolve(undefined);
      } else {
        // Check if in recent messages
        const recentMessages = this.messages.get(channel);
        if (recentMessages && Array.from(recentMessages.values()).some((m) => m.M_id === message)) {
          for (const [key, value] of recentMessages.entries()) {
            if (value.M_id !== message) {
              recentMessages.delete(key);
            }
          }
          resolve(Array.from(recentMessages.values())[0]);
        } else {
          // Check if in file
          const filePath = this.database_messages + '/' + channel + '.json';
          if (existsSync(filePath)) {
            readFile(filePath, 'utf8', (err, current_file) => {
              if (err) {
                reject(err);
              } else {
                const parsedData = JSON.parse(current_file) as Array<[string, Message]>;

                const database = new Map(parsedData);

                // Filter out messages with the same id as input
                let foundMessage;
                for (const [key, value] of database.entries()) {
                  if (value.M_id === message) {
                    foundMessage = database.get(key) as Message;

                    break;
                  }
                }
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
    for (const user of this.users) {
      if (user.user === userid) {
        // return user
        return user;
      }
    }
    debug('User not present');
    return undefined;
  }

  /**
   * get a channel from the database
   * @param channelid
   * @returns channel | undefined
   */
  getChannel(channelid: ChannelId): Channel | undefined {
    for (const channel of this.channels) {
      if (channel.id === channelid) {
        return channel;
      }
    }
    debug('Channel was not found');
    return undefined;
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
   * gets file data sync for testing
   * @param id
   * @returns file if it exists, undefined otherwise
   */

  getFileSync(id: FileId): Buffer | undefined {
    if (existsSync(this.database_files + '/' + id + '.bin')) {
      return readFileSync(this.database_files + '/' + id + '.bin');
    }
    return undefined;
  }

  getFileCreateDate(id: FileId): Date | undefined {
    if (existsSync(this.database_files + '/' + id + '.bin')) {
      return statSync(this.database_files + '/' + id + '.bin').mtime;
    }
    return undefined;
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
    for (const user of this.users) {
      if (user.username && user.username.toLowerCase() === user_name.toLowerCase()) result.push(user);
    }
    return result;
  }

  /**
   * get Channels with a specific name (not unique)
   * @param channel_name
   * @returns Array with channels
   */
  getChannelsWithName(channel_name: ChannelName): Channel[] {
    const result: Channel[] = [];
    for (const channel of this.channels) {
      if (channel.name.toLowerCase() === channel_name.toLowerCase()) result.push(channel);
    }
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
    for (const channel of this.channels) {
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
    for (const chan of this.channels) {
      if (chan.id === channel) {
        for (const client of this.users) {
          if (client.user === user) {
            //check if already present
            if (chan.users.includes(user) || client.channels.includes(channel)) return;
            chan.users.push(user);
            client.channels.push(channel);
            return;
          }
        }
        debug('user does not exist');
        return;
      }
    }
    debug('Channel does not exist');
    return;
  }

  /**
   * removes user from channel, if channel is then empty removes channel
   * @param user: id
   * @param channel: id
   */
  async leaveChannel(user: UserId, channel: ChannelId) {
    for (const chan of this.channels) {
      if (chan.id === channel) {
        chan.users = chan.users.filter((usr) => usr !== user);
        //remove if channel is empty
        if (chan.users.length === 0) await this.removeChannel(chan.id);
        //remove channel id from user
        for (const client of this.users) {
          if (client.user === user) {
            client.channels = client.channels.filter((c) => c !== channel);
            return;
          }
        }
        debug('user does not exist');
        return;
      }
    }
    debug('Channel does not exist');
    return;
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
   * returns all users that have been inactive for a certain amount of time
   * @param online_users: id's of users that are currently online
   * @param time: time in ms that a user has to be inactive
   * @param interval: time in ms, if positive, the user has to be inactive for at least time and at most time + interval
   */
  inactiveUsers(online_users: UserId[], time: number, interval: number = -1) {
    const currentTime = new Date().getTime();
    return this.users
      .filter((user) => !online_users.includes(user.user))
      .filter((user) => {
        const inactiveTime = currentTime - new Date(user.last_seen).getTime();
        return inactiveTime >= time && (interval === -1 || inactiveTime <= time + interval);
      });
  }

  /**
   * Send an email to inactive users a month before their data will be purged.
   * Assumes this function is called once a day.
   * @param online_users
   */
  purgeNotification(online_users: UserId[], interval: number) {
    const clients = this.inactiveUsers(online_users, WARN_TIME, interval);
    for (const client of clients) {
      sendPurgeNotification(client.user);
    }
    return;
  }

  /**
   * deletes inactive users and channels from the database
   * @param online_users: id's off users that are currently online
   */

  databasePurge(online_users: UserId[]) {
    const parsedData: DatabaseClientsChannels = { channels: this.channels, clients: this.users };
    const clients = this.inactiveUsers(online_users, PURGE_TIME);
    for (const client of clients) {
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
