//@authors Kobe Raspoet, Abtin Mojarad, Yusuf Taskiran

import type { User, Channel, Message, DatabaseMessages, DatabaseClientsChannels } from './interfaces.mjs';
//import lockfile from 'proper-lockfile';
import type { ChannelId, UserId, MessageId, UserNick, ChannelName, FileId } from '../protocol/proto.mjs';
import {
  unlink,
  existsSync,
  readFileSync,
  readFile,
  writeFileSync,
  unlinkSync,
  writeFile,
  promises as fsPromises,
} from 'fs';
import { debug, error } from 'console';
import { commandRegistry } from '../chat-client/user-commands.mjs';
import { resolve } from 'path';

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
  //users and channels
  users: User[];
  channels: Channel[];
  //messages
  messsages = new Map<ChannelId, Message[]>();
  //lock
  private users_channelsLockPath: string;
  private messages_p_channelLockPath: string[];

  constructor(database_clients_channels: string, database_messages: string, database_files: string) {
    this.database_clients_channels = database_clients_channels;
    this.database_messages = database_messages;
    this.database_files = database_files;
    this.users = [];
    this.channels = [];
    this.users_channelsLockPath = '/team-07/database-files/database-clients-channels.json';
    this.messages_p_channelLockPath = [];
  }

  /**
   * loads user and channels data from database files to local
   */

  async loadUsersAndChannels(): Promise<boolean> {
    return new Promise((resolve, reject) => {
      readFile(this.database_clients_channels, 'utf8', (err, data) => {
        if (err) {
          reject(err);
        }
        const parsedData = JSON.parse(data) as DatabaseClientsChannels;
        this.users = parsedData.clients;
        this.channels = parsedData.channels;
        resolve(true);
      });
    });
  }

  // async loadUsersAndChannels(): Promise<boolean> {
  //   let users_channelsRelease: (() => Promise<void>) | undefined;

  //   try {
  //     // Acquire locks
  //     users_channelsRelease = await lockfile.lock(this.users_channelsLockPath);

  //     // Read users and channels
  //     const usersData = await fsPromises.readFile(this.database_clients_channels + '/users.json', 'utf8');
  //     const parsedUserData = JSON.parse(usersData) as DatabaseClientsChannels;
  //     this.users = parsedUserData.clients;

  //     return true;
  //   } catch (error) {
  //     console.error('Error parsing or reading files:', error);
  //     throw new Error('Error loading users and channels');
  //   } finally {
  //     // Release the locks in the finally block to ensure they happen even if there's an error
  //     if (users_channelsRelease) {
  //       await users_channelsRelease();
  //     }
  //   }
  // }

  /**
   * stores Users and Channels to database files
   */
  // saveUsersAndChannels() {
  //   const data: DatabaseClientsChannels = { clients: this.users, channels: this.channels };
  //   writeFileSync(this.database_clients_channels, JSON.stringify(data, null, 2), 'utf-8');
  // }

  // LOCK;
  async saveUsersAndChannels(): Promise<boolean> {
    return new Promise((resolve, reject) => {
      const data: DatabaseClientsChannels = { clients: this.users, channels: this.channels };
      writeFile(this.database_clients_channels, JSON.stringify(data, null, 2), 'utf8', (err) => {
        if (err) {
          reject(err);
        }
        resolve(true);
      });
    });
  }

  // async saveUsersAndChannels() {
  //   const data: DatabaseClientsChannels = { clients: this.users, channels: this.channels };
  //   await fsPromises.writeFile(this.database_clients_channels, JSON.stringify(data, null, 2), 'utf8').catch((error) => {
  //     console.error('Error writing file:', error);
  //     throw new Error('Error saving users and channels');
  //   });
  //   return true;
  // }

  // async saveUsersAndChannels(): Promise<boolean> {
  //   let users_channelsRelease: (() => Promise<void>) | undefined;

  //   try {
  //     // Acquire locks
  //     users_channelsRelease = await lockfile.lock(this.users_channelsLockPath);

  //     // Write users and channels
  //     const data: DatabaseClientsChannels = { clients: this.users, channels: this.channels };
  //     await fsPromises
  //       .writeFile(this.database_clients_channels, JSON.stringify(data, null, 2), 'utf8')
  //       .catch((error) => {
  //         console.error('Error writing file:', error);
  //         throw new Error('Error saving users and channels');
  //       });

  //     return true;
  //   } catch (error) {
  //     console.error('Error parsing or reading files:', error);
  //     throw new Error('Error loading users and channels');
  //   } finally {
  //     // Release the locks in the finally block to ensure they happen even if there's an error
  //     if (users_channelsRelease) {
  //       await users_channelsRelease();
  //     }
  //   }
  // }

  /**
   * loads (maximum) count most recent messages from a channel out of the database file and returns them
   * @param channel
   * @param count: number of messages, count = -1 returns ALL messages
   * @returns Message[] or undefined if not valid
   */
  // loadMessagesFrom(channel: ChannelId, count: number): Message[] | undefined {
  //   this.storeMessages(channel, 0);
  //   if (!existsSync(this.database_messages + '/' + channel + '.json')) {
  //     return undefined;
  //   }
  //   if (!this.channels.some((c) => c.id === channel)) {
  //     debug('channel does not exits');
  //     return undefined;
  //   }
  //   const data = readFileSync(this.database_messages + '/' + channel + '.json', 'utf-8');
  //   const parsedData = JSON.parse(data) as DatabaseMessages;
  //   if (count === -1) {
  //     return parsedData.messages;
  //   }
  //   return parsedData.messages.slice(count < parsedData.messages.length ? -count : 0);
  // }

  // LOCK
  // async loadMessagesFrom(channel: ChannelId, count: number): Promise<Message[] | undefined> {
  //   return new Promise((resolve, reject) => {
  //     this.storeMessages(channel, 0)
  //       .then(() => {
  //         if (!existsSync(this.database_messages + '/' + channel + '.json')) {
  //           resolve(undefined);
  //         }
  //         if (!this.channels.some((c) => c.id === channel)) {
  //           debug('channel does not exist');
  //           resolve(undefined);
  //         }
  //         readFile(this.database_messages + '/' + channel + '.json', 'utf-8', (err, data) => {
  //           if (err) {
  //             reject(err);
  //           }
  //           const parsedData = JSON.parse(data) as DatabaseMessages;
  //           if (count === -1) {
  //             resolve(parsedData.messages);
  //           }
  //           resolve(parsedData.messages.slice(count < parsedData.messages.length ? -count : 0));
  //         });
  //       })
  //       .catch((error) => {
  //         reject(error);
  //       });
  //   });
  // }

  async loadMessagesFrom(channel: ChannelId, count: number): Promise<Message[] | undefined> {
    return new Promise((resolve, reject) => {
      this.storeMessages(channel, 0)
        .then(() => {
          const filePath = this.database_messages + '/' + channel + '.json';

          if (!existsSync(filePath)) {
            resolve(undefined);
            return;
          }

          if (!this.channels.some((c) => c.id === channel)) {
            debug('channel does not exist');
            resolve(undefined);
            return;
          }

          readFile(filePath, 'utf-8', (err, data) => {
            if (err) {
              reject(err);
              return;
            }

            try {
              const parsedData = JSON.parse(data) as DatabaseMessages;
              if (count === -1) {
                resolve(parsedData.messages);
              } else {
                resolve(parsedData.messages.slice(count < parsedData.messages.length ? -count : 0));
              }
            } catch (error) {
              reject(error);
            }
          });
        })
        .catch((error) => {
          reject(error);
        });
    });
  }

  /**
   * returns the messages in the buffer of channel (recent messages)
   * @param channel: channelId
   * @returns a message array with all the messages in the buffer (= recent messages)
   */
  // getRecentMessages(channel: ChannelId): Message[] {
  //   if (this.messsages.has(channel)) return this.messsages.get(channel) as Message[];
  //   return [];
  // }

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

  // storeMessages(channel: ChannelId, count: number) {
  //   if (!this.channels.some((c) => c.id === channel)) {
  //     debug('channel does not exist');
  //     return false;
  //   }
  //   if (this.messsages.has(channel)) {
  //     const len = (this.messsages.get(channel) as Message[]).length;
  //     if (len < count) return false;
  //     const msg = (this.messsages.get(channel) as Message[]).slice(0, len - count);
  //     this.messsages.set(channel, (this.messsages.get(channel) as Message[]).slice(len - count));
  //     //write msg to file
  //     const path = this.database_messages + '/' + channel + '.json';
  //     if (existsSync(path)) {
  //       const file = readFileSync(path, 'utf8');
  //       const database = JSON.parse(file) as DatabaseMessages;
  //       database.messages.push(...msg);
  //       writeFileSync(path, JSON.stringify(database, undefined, 2));
  //       return true;
  //     } else {
  //       const database: DatabaseMessages = { messages: msg };
  //       writeFileSync(path, JSON.stringify(database, undefined, 2));
  //       return true;
  //     }
  //   } else {
  //     return false;
  //   }
  // }

  // LOCK
  async storeMessages(channel: ChannelId, count: number): Promise<boolean> {
    return new Promise((resolve, reject) => {
      if (!this.channels.some((c) => c.id === channel)) {
        debug('channel does not exist');
        resolve(false);
      }
      if (this.messsages.has(channel)) {
        const len = (this.messsages.get(channel) as Message[]).length;
        if (len < count) resolve(false);
        const msg = (this.messsages.get(channel) as Message[]).slice(0, len - count);
        this.messsages.set(channel, (this.messsages.get(channel) as Message[]).slice(len - count));
        //write msg to file
        const path = this.database_messages + '/' + channel + '.json';
        if (existsSync(path)) {
          readFile(path, 'utf8', (err, file) => {
            if (err) {
              reject(err);
            }
            const database = JSON.parse(file) as DatabaseMessages;
            database.messages.push(...msg);
            writeFile(path, JSON.stringify(database, undefined, 2), (err) => {
              if (err) {
                reject(err);
              }
              resolve(true);
            });
          });
        } else {
          const database: DatabaseMessages = { messages: msg };
          writeFile(path, JSON.stringify(database, undefined, 2), (err) => {
            if (err) {
              reject(err);
            }
            resolve(true);
          });
        }
      } else {
        resolve(false);
      }
    });
  }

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
      debug('channel does not exits');
      return false;
    }
    if (this.getChannel(message.channel)?.messages.includes(message.M_id)) {
      debug('messsage with M_id already present in channel');
    }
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
  // addFile(id: FileId, channelId: string, file: Uint8Array) {
  //   if (existsSync(this.database_files + '/' + id + '.bin')) return false;
  //   if (!this.channels.some((c) => c.id === channelId)) return false;
  //   writeFileSync(this.database_files + '/' + id + '.bin', file);
  //   //add id to channel
  //   for (const channel of this.channels) {
  //     if (channel.id === channelId) {
  //       channel.files.push(id);
  //       return true;
  //     }
  //   }
  //   debug('Channel does not exist');
  //   return false;
  // }

  async addFile(id: FileId, channelId: string, file: Uint8Array): Promise<boolean> {
    return new Promise((resolve, reject) => {
      if (existsSync(this.database_files + '/' + id + '.bin')) resolve(false);
      if (!this.channels.some((c) => c.id === channelId)) resolve(false);
      writeFile(this.database_files + '/' + id + '.bin', file, (err) => {
        if (err) {
          reject(err);
        }
      });
      //add id to channel
      for (const channel of this.channels) {
        if (channel.id === channelId) {
          channel.files.push(id);
          resolve(true);
        }
      }
      debug('Channel does not exist');
      resolve(false);
    });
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
        const new_channel: Channel = {
          name: channel.name,
          id: channel.id,
          users: channel.users.filter((user) => user !== userID),
          messages: channel.messages,
          files: channel.files,
        };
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
    return true;
  }

  /**
   * removes a message from the database in a specific channel
   * @param message: messageId
   * @param channel: ChannelId
   * @returns a boolean indicating success
   */
  // removeMessage(message: MessageId, channel: ChannelId) {
  //   if (!this.channels.some((c) => c.id === channel)) {
  //     debug('channel does not exits');
  //     return false;
  //   }
  //   //check if in recent messages
  //   if (this.messsages.get(channel)?.some((m) => m.M_id === message)) {
  //     this.messsages.get(channel)?.filter((m) => m.M_id !== message);
  //     return true;
  //   } else if (existsSync(this.database_messages + '/' + channel + '.json')) {
  //     const current_file = readFileSync(this.database_messages + '/' + channel + '.json', 'utf8');
  //     const current_database = JSON.parse(current_file) as DatabaseMessages;
  //     const len = current_database.messages.length;
  //     //filter out messages with the same id as input
  //     current_database.messages = current_database.messages.filter((msg) => msg.M_id !== message);
  //     //if there were messages with the same id, write the filtered result to the file
  //     if (len !== current_database.messages.length) {
  //       writeFileSync(this.database_messages + '/' + channel + '.json', JSON.stringify(current_database, undefined, 2));
  //       return true;
  //     }
  //     return false;
  //   }
  //   return false;
  // }

  // async removeMessage(message: MessageId, channel: ChannelId): Promise<boolean> {
  //   return new Promise((resolve, reject) => {
  //     if (!this.channels.some((c) => c.id === channel)) {
  //       debug('channel does not exits');
  //       resolve(false);
  //     }
  //     //check if in recent messages
  //     if (this.messsages.get(channel)?.some((m) => m.M_id === message)) {
  //       this.messsages.get(channel)?.filter((m) => m.M_id !== message);
  //       resolve(true);
  //     } else if (existsSync(this.database_messages + '/' + channel + '.json')) {
  //       readFile(this.database_messages + '/' + channel + '.json', 'utf8', (err, current_file) => {
  //         if (err) {
  //           reject(err);
  //         }
  //         const current_database = JSON.parse(current_file) as DatabaseMessages;
  //         const len = current_database.messages.length;
  //         //filter out messages with the same id as input
  //         current_database.messages = current_database.messages.filter((msg) => msg.M_id !== message);
  //         //if there were messages with the same id, write the filtered result to the file
  //         if (len !== current_database.messages.length) {
  //           writeFile(
  //             this.database_messages + '/' + channel + '.json',
  //             JSON.stringify(current_database, undefined, 2),
  //             (err) => {
  //               if (err) {
  //                 reject(err);
  //               }
  //               resolve(true);
  //             },
  //           );
  //         }
  //         resolve(false);
  //       });
  //     }
  //     resolve(false);
  //   });
  // }

  async removeMessage(message: MessageId, channel: ChannelId): Promise<boolean> {
    return new Promise((resolve, reject) => {
      if (!this.channels.some((c) => c.id === channel)) {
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
  // removeChannel(channel: ChannelId): boolean {
  //   if (!this.channels.some((existingChannel) => existingChannel.id === channel)) {
  //     debug('Channel does not exist');
  //     return false;
  //   }
  //   for (const chan of this.channels) {
  //     if (chan.id === channel) {
  //       const indexOfChannel = this.channels.indexOf(chan);
  //       this.channels.splice(indexOfChannel);
  //       //remove channel id from its users
  //       for (const user of chan.users) {
  //         const new_user = this.users.filter((client) => client.user === user)[0];
  //         if (new_user === undefined) return false;
  //         new_user.channels = new_user.channels.filter((c) => c !== channel);
  //         new_user.invites = new_user.invites.filter((inv) => inv.channel !== chan.id);
  //         this.users = this.users.filter((client) => client.user !== user);
  //         this.users.push(new_user);
  //       }
  //       //remove messages
  //       if (existsSync(this.database_messages + '/' + chan.id + '.json'))
  //         unlinkSync(this.database_messages + '/' + chan.id + '.json');
  //       //remove files
  //       for (const fileID of chan.files) {
  //         this.removeFile(fileID);
  //       }
  //       //write to db file
  //       this.saveUsersAndChannels()
  //         .then(() => {})
  //         .catch((error) => {
  //           console.log(error);
  //         });
  //       //  return true;
  //     }
  //   }
  //   return false;
  // }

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
            this.removeFile(fileID).catch((error) => reject(error));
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
  // removeFile(id: FileId) {
  //   if (!existsSync(this.database_files + '/' + id + '.bin')) return false;
  //   //remove file from channels
  //   for (const channel of this.channels) {
  //     channel.files = channel.files.filter((f) => f !== id);
  //   }
  //   //remove file itself
  //   unlinkSync(this.database_files + '/' + id + '.bin');
  //   return true;
  // }

  // async removeFile(id: FileId): Promise<boolean> {
  //   return new Promise((resolve, reject) => {
  //     if (!existsSync(this.database_files + '/' + id + '.bin')) resolve(false);
  //     //remove file from channels
  //     for (const channel of this.channels) {
  //       channel.files = channel.files.filter((f) => f !== id);
  //     }
  //     //remove file itself
  //     unlink(this.database_files + '/' + id + '.bin', (err) => {
  //       if (err) {
  //         reject(err);
  //       }
  //     });
  //     resolve(true);
  //   });
  // }

  async removeFile(id: FileId): Promise<boolean> {
    return new Promise((resolve, reject) => {
      const filePath = this.database_files + '/' + id + '.bin';

      if (!existsSync(filePath)) {
        resolve(false);
        return;
      }

      // Remove file from channels
      for (const channel of this.channels) {
        channel.files = channel.files.filter((f) => f !== id);
      }

      // Remove file itself
      unlink(filePath, (err) => {
        if (err) {
          reject(err);
        } else {
          resolve(true);
        }
      });
    });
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
  // getMessage(message: MessageId, channel: ChannelId): Message | undefined {
  //   if (!this.channels.some((c) => c.id === channel)) {
  //     debug('channel does not exits');
  //     return undefined;
  //   }
  //   //check if in recent messages
  //   if (this.messsages.get(channel)?.some((m) => m.M_id === message)) {
  //     return this.messsages.get(channel)?.filter((m) => m.M_id === message)[0];
  //   } else if (existsSync(this.database_messages + '/' + channel + '.json')) {
  //     const current_file = readFileSync(this.database_messages + '/' + channel + '.json', 'utf8');
  //     const current_database = JSON.parse(current_file) as DatabaseMessages;
  //     //filter out messages with the same id as input
  //     return current_database.messages.filter((msg) => msg.M_id === message)[0];
  //   }
  //   return undefined;
  // }

  // async getMessage(message: MessageId, channel: ChannelId): Promise<Message | undefined> {
  //   return new Promise((resolve, reject) => {
  //     if (!this.channels.some((c) => c.id === channel)) {
  //       debug('channel does not exist');
  //       resolve(undefined);
  //     }
  //     //check if in recent messages
  //     if (this.messsages.get(channel)?.some((m) => m.M_id === message)) {
  //       resolve(this.messsages.get(channel)?.filter((m) => m.M_id === message)[0]);
  //     } else if (existsSync(this.database_messages + '/' + channel + '.json')) {
  //       readFile(this.database_messages + '/' + channel + '.json', 'utf8', (err, current_file) => {
  //         if (err) {
  //           reject(err);
  //         }
  //         const current_database = JSON.parse(current_file) as DatabaseMessages;
  //         //filter out messages with the same id as input
  //         resolve(current_database.messages.filter((msg) => msg.M_id === message)[0]);
  //       });
  //     }
  //     resolve(undefined);
  //   });
  // }

  async getMessage(message: MessageId, channel: ChannelId): Promise<Message | undefined> {
    return new Promise((resolve, reject) => {
      if (!this.channels.some((c) => c.id === channel)) {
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
   * gets file data
   * @param id
   * @returns file if it exists, undefined otherwise
   */
  // getFile(id: FileId) {
  //   if (existsSync(this.database_files + '/' + id + '.bin')) {
  //     const data = readFileSync(this.database_files + '/' + id + '.bin');
  //     return data;
  //   }
  //   return undefined;
  // }

  // async getFile(id: FileId): Promise<Buffer | undefined> {
  //   return new Promise((resolve, reject) => {
  //     if (existsSync(this.database_files + '/' + id + '.bin')) {
  //       readFile(this.database_files + '/' + id + '.bin', (err, data) => {
  //         if (err) {
  //           reject(err);
  //         }
  //         resolve(data);
  //       });
  //     }
  //     resolve(undefined);
  //   });
  // }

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
   * deletes inactive users and channels from the database
   * @param online_users: id's off users that are currently online
   */
  //   async databasePurge(online_users: UserId[]) {
  //     const parsedData: DatabaseClientsChannels = { channels: this.channels, clients: this.users };
  //     for (const client of parsedData.clients) {
  //       //check if currently online
  //       if (online_users.includes(client.user)) {
  //         break;
  //       }
  //       const last_seen_date = new Date(client.last_seen);
  //       const last_seen_time = last_seen_date.getTime();
  //       const currTime = new Date().getTime();
  //       if (currTime - last_seen_time >= PURGE_TIME) {
  //         for (const channelID of client.channels) {
  //           this.deleteInactiveUserFromChannel(parsedData, channelID, client.user);
  //         }
  //         // use the removeUser function
  //         const indexOfClient = parsedData.clients.indexOf(client);
  //         parsedData.clients.splice(indexOfClient);
  //         for (const user of parsedData.clients) {
  //           user.friends = user.friends.filter((id) => id !== client.user);
  //           user.invites = user.invites.filter((inv) => inv.user !== client.user);
  //           user.friend_requests = user.friend_requests.filter((id) => id !== client.user);
  //         }
  //       }
  //     }
  //     // delete inactive channel (i.e channels without any users)
  //     for (const channel of parsedData.channels) {
  //       if (channel.users.length === 0) {
  //         if (existsSync(this.database_messages + '/' + channel.id + '.json'))
  //           unlinkSync(this.database_messages + '/' + channel.id + '.json');
  //         for (const file of channel.files) {
  //           await this.removeFile(file);
  //         }
  //         // remove the inactive channel
  //         const indexOfChannel = parsedData.channels.indexOf(channel);
  //         parsedData.channels.splice(indexOfChannel);
  //         for (const user of parsedData.clients) {
  //           user.channels = user.channels.filter((c) => c !== channel.id);
  //           user.invites = user.invites.filter((inv) => inv.channel !== channel.id);
  //         }
  //       }
  //     }
  //     writeFileSync(this.database_clients_channels, JSON.stringify(parsedData, null, 2), 'utf-8');
  //     await this.loadUsersAndChannels()
  //       .then(() => {})
  //       .catch((error) => {
  //         console.log(error);
  //       });
  //     return;
  //   }

  async databasePurge(online_users: UserId[]) {
    const parsedData: DatabaseClientsChannels = { channels: this.channels, clients: this.users };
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
          await this.removeFile(file);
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
    await this.loadUsersAndChannels();
    return;
  }
}
