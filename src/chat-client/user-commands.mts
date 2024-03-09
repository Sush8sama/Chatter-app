// @author Luna Mei Baeyens
// @date 2023-11-22

import type { WebSocket } from 'ws';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import {
  ChannelInfoSchema,
  MessageInfo,
  LogoutInfo,
  MessageLookup,
  FriendInfo,
  View,
  InviteInfo,
} from '../help-functions/type-parsing/protocol-types.mjs';
import { requestFile, sendFile } from '../help-functions/file-sharing/file-sharing.mjs';
import { getPublicKeys, getUserOpenChannel, isEncryptedChannel } from './chat-client.mjs';
import { encryptData } from '../help-functions/crypto/asymmetric-encryption.mjs';

interface Command {
  description: string;
  useIn: UseIn;
  execute: (params: string[], ws: WebSocket) => void;
  expectedArgs?: number;
  getHelpMessage?: () => string;
}

enum UseIn {
  main = 'main',
  channel = 'channel',
  both = 'both',
  none = 'none',
}

/**
 * Creates a new channel.
 */
class CreateChannelCommand implements Command {
  description = 'Create a new channel.';
  useIn = UseIn.main;
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['create_channel'], ws);
      }
      return;
    }
    if (!checkValidity('create_channel', this.expectedArgs, params.length)) {
      return;
    }
    const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
      channelName: params[0],
      channelID: params[0],
      user: '',
      action: 'create',
    });
    const channelString = JSON.stringify(channel, null);
    sendData(channelString, 'ChannelInfoSchema', ws);
  }
  getHelpMessage() {
    return 'Usage: create_channel <channelname>';
  }
}

/**
 * Creates a new encrypted channel.
 */
class CreateEncryptedChannelCommand implements Command {
  description = 'Create a new encrypted channel.';
  useIn = UseIn.main;
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['create_encrypted_channel'], ws);
      }
      return;
    }
    if (!checkValidity('create_encrypted_channel', this.expectedArgs, params.length)) {
      return;
    }
    const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
      channelName: params[0],
      channelID: params[0],
      user: '',
      action: 'create_encrypted',
    });
    const channelString = JSON.stringify(channel, null);
    sendData(channelString, 'ChannelInfoSchema', ws);
  }
  getHelpMessage() {
    return 'Usage: create_encrypted_channel <channelname>';
  }
}

/**
 * View all joined channels.
 */
class ViewUsersCommand implements Command {
  description = 'View all users in this channel.';
  useIn = UseIn.channel;
  expectedArgs = 0;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['view_users'], ws);
      }
      return;
    }
    if (!checkValidity('view_users', this.expectedArgs, params.length)) {
      return;
    }
    const viewUsers: View = View.parse({
      view: 'users',
      action: '',
      user: '',
      channel: getUserOpenChannel(),
    });
    const viewUsersString = JSON.stringify(viewUsers, null);
    sendData(viewUsersString, 'View', ws);
  }
  getHelpMessage() {
    return 'Usage: view_users';
  }
}

/**
 * View all joined channels.
 */
class ViewJoinedChannelsCommand implements Command {
  description = 'View all joined channels.';
  useIn = UseIn.main;
  expectedArgs = 0;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['view_channels'], ws);
      }
      return;
    }
    if (!checkValidity('view_channels', this.expectedArgs, params.length)) {
      return;
    }
    const viewChannel: View = View.parse({
      view: 'channels',
      action: '',
      user: '',
      channel: '',
    });
    const viewChannelString = JSON.stringify(viewChannel, null);
    sendData(viewChannelString, 'View', ws);
  }
  getHelpMessage() {
    return 'Usage: view_channels';
  }
}

/**
 * Join a channel.
 */
class JoinChannelCommand implements Command {
  description = 'Join a channel.';
  useIn = UseIn.main;
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['join'], ws);
      }
      return;
    }
    if (!checkValidity('join', this.expectedArgs, params.length)) {
      return;
    }
    const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
      channelName: params[0],
      channelID: params[0],
      user: '',
      action: 'join',
    });
    const channelString = JSON.stringify(channel, null);
    sendData(channelString, 'ChannelInfoSchema', ws);
  }
  getHelpMessage() {
    return 'Usage: join <channelname>';
  }
}

/**
 * Leave a channel.
 */
class LeaveChannelCommand implements Command {
  description = 'Leave a channel.';
  useIn = UseIn.main;
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['leave'], ws);
      }
      return;
    }
    if (!checkValidity('leave', this.expectedArgs, params.length)) {
      return;
    }
    const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
      channelName: params[0],
      channelID: params[0],
      user: '',
      action: 'leave',
    });
    const channelString = JSON.stringify(channel, null);
    sendData(channelString, 'ChannelInfoSchema', ws);
  }
  getHelpMessage() {
    return 'Usage: leave <channelname>';
  }
}

class OpenChannelCommand implements Command {
  description = 'Opens a channel and shows all messages in that channel.';
  useIn = UseIn.main;
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['open_channel'], ws);
      }
      return;
    }
    if (!checkValidity('open_channel', this.expectedArgs, params.length)) {
      return;
    }
    const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
      channelName: params[0],
      channelID: params[0],
      user: '',
      action: 'open',
    });
    const channelString = JSON.stringify(channel, null);
    sendData(channelString, 'ChannelInfoSchema', ws);
  }
  getHelpMessage() {
    return 'Usage: open_channel <channelname>';
  }
}

class CloseChannelCommand implements Command {
  description = 'Close a channel.';
  useIn = UseIn.channel;
  expectedArgs = 0;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['close_channel'], ws);
      }
      return;
    }
    if (!checkValidity('close_channel', this.expectedArgs, params.length)) {
      return;
    }
    const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
      channelName: getUserOpenChannel(),
      channelID: getUserOpenChannel(),
      user: '',
      action: 'close',
    });
    const channelString = JSON.stringify(channel, null);
    sendData(channelString, 'ChannelInfoSchema', ws);
  }
  getHelpMessage() {
    return 'Usage: close_channel';
  }
}

/**
 * Send a message in a channel.
 */
class SendCommand implements Command {
  description = 'Send a message in a channel.';
  useIn = UseIn.none;
  expectedArgs = 2;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['send'], ws);
      }
      return;
    }
    if (!checkValidity('send', this.expectedArgs, params.length)) {
      return;
    }
    const inputMsg = params.splice(1).join(' ');
    let msg: string | [string, string][] = inputMsg;

    if (isEncryptedChannel()) {
      const inputData = Buffer.from(inputMsg);
      const encrypted = new Map<string, string>();
      const publicKeys = getPublicKeys();
      for (const [userId, publicKey] of publicKeys) {
        const encryptedData = encryptData(publicKey, inputData);
        const encryptedMsg = encryptedData.toString('base64');
        encrypted.set(userId, encryptedMsg);
      }
      msg = Array.from(encrypted.entries());
    }

    const message: MessageInfo = MessageInfo.parse({
      M_id: 'message - ' + new Date(Date.now()).toUTCString() + new Date(Date.now()).getMilliseconds(),
      time: new Date(Date.now()).toUTCString(),
      sender: '',
      msg: msg,
      channel: params[0],
      to: '',
      action: 'send',
    });
    const messageString = JSON.stringify(message, null);
    sendData(messageString, 'MessageInfo', ws);
  }
  getHelpMessage() {
    return 'Usage: <message>';
  }
}

/**
 * Send a private message in a channel.
 */
class SendPrivateCommand implements Command {
  description = 'Send a message in a channel to a specific person if you are friends.';
  useIn = UseIn.channel;
  expectedArgs = 2;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['send_private'], ws);
      }
      return;
    }
    if (!checkValidity('send_private', this.expectedArgs, params.length)) {
      return;
    }
    const message: MessageInfo = MessageInfo.parse({
      M_id: 'message - ' + new Date(Date.now()).toUTCString() + new Date(Date.now()).getMilliseconds(),
      time: new Date(Date.now()).toUTCString(),
      sender: '',
      msg: params.splice(1).join(' '),
      channel: getUserOpenChannel(),
      to: params[0],
      action: 'send_private',
    });
    const messageString = JSON.stringify(message, null);
    sendData(messageString, 'MessageInfo', ws);
  }
  getHelpMessage() {
    return 'Usage: send_private <usernamer of friend> <message>';
  }
}

/**
 * Send a file in a channel.
 */
class SendFileCommand implements Command {
  description = 'Send a file in a channel.';
  useIn = UseIn.channel;
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['send_file'], ws);
      }
      return;
    }
    if (!checkValidity('send_file', this.expectedArgs, params.length)) {
      return;
    }
    const channelId = getUserOpenChannel();
    const filePath = params[0];
    if (channelId === undefined || filePath === undefined) return;
    void sendFile(channelId, filePath, ws);
  }
  getHelpMessage() {
    return 'Usage: send_file <filepath>';
  }
}

/**
 * Download a file from a channel.
 */
class DownloadFileCommand implements Command {
  description = 'Download a file from a channel.';
  useIn = UseIn.both;
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['download_file'], ws);
      }
      return;
    }
    if (!checkValidity('download_file', this.expectedArgs, params.length)) {
      return;
    }
    const fileId = params[0];
    if (fileId === undefined) return;
    requestFile(fileId, ws);
  }
  getHelpMessage() {
    return 'Usage: download_file <fileid>';
  }
}

/**
 * Logs a user out.
 */
class LogoutCommand implements Command {
  description = 'Log a user out.';
  useIn = UseIn.both;
  expectedArgs = 0;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['logout'], ws);
      }
      return;
    }
    if (!checkValidity('logout', this.expectedArgs, params.length)) {
      return;
    }
    const logout: LogoutInfo = LogoutInfo.parse('');
    const logoutString = JSON.stringify(logout, null);
    sendData(logoutString, 'LogoutInfo', ws);
    ws.close();
  }
  getHelpMessage() {
    return 'Usage: logout';
  }
}

class AddFriendCommand implements Command {
  description = 'Send a friend request to another user.';
  useIn = UseIn.both;
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['send_friendrequest'], ws);
      }
      return;
    }
    if (!checkValidity('send_friendrequest', this.expectedArgs, params.length)) {
      return;
    }
    const addFriend: FriendInfo = FriendInfo.parse({
      sender: '',
      receiver: params[0],
      action: 'add',
    });
    const addFriendString = JSON.stringify(addFriend, null);
    sendData(addFriendString, 'FriendInfo', ws);
  }
  getHelpMessage() {
    return 'Usage: add_friend <username of friend>';
  }
}

class AcceptFriendRequestCommand implements Command {
  description = 'Accept a friend request from another user.';
  useIn = UseIn.both;
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['accept_friend'], ws);
      }
      return;
    }
    if (!checkValidity('accept_friend', this.expectedArgs, params.length)) {
      return;
    }
    const acceptFriend: FriendInfo = FriendInfo.parse({
      sender: '',
      receiver: params[0],
      action: 'accept',
    });
    const acceptFriendString = JSON.stringify(acceptFriend, null);
    sendData(acceptFriendString, 'FriendInfo', ws);
  }
  getHelpMessage() {
    return 'Usage: accept_friend <username of friend>';
  }
}

class RemoveFriendCommand implements Command {
  description = 'Remove a friend.';
  useIn = UseIn.both;
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['remove_friend'], ws);
      }
      return;
    }
    if (!checkValidity('remove_friend', this.expectedArgs, params.length)) {
      return;
    }
    const removeFriend: FriendInfo = FriendInfo.parse({
      sender: '',
      receiver: params[0],
      action: 'remove',
    });
    const removeFriendString = JSON.stringify(removeFriend, null);
    sendData(removeFriendString, 'FriendInfo', ws);
  }
  getHelpMessage() {
    return 'Usage: remove_friend <username of friend>';
  }
}

class ViewFriendRequestsCommand implements Command {
  description = 'View all friend requests.';
  useIn = UseIn.both;
  expectedArgs = 0;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['view_requests'], ws);
      }
      return;
    }
    if (!checkValidity('view_requests', this.expectedArgs, params.length)) {
      return;
    }
    const viewFriendRequests: View = View.parse({
      view: 'friend_requests',
      action: '',
      user: '',
      channel: '',
    });
    const viewFriendRequestString = JSON.stringify(viewFriendRequests, null);
    sendData(viewFriendRequestString, 'View', ws);
  }
  getHelpMessage() {
    return 'Usage: view_requests';
  }
}

class ViewFriendsCommand implements Command {
  description = 'View all friends.';
  useIn = UseIn.both;
  expectedArgs = 0;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['view_friends'], ws);
      }
      return;
    }
    if (!checkValidity('view_friends', this.expectedArgs, params.length)) {
      return;
    }
    const viewFriends: View = View.parse({
      view: 'friends',
      action: '',
      user: '',
      channel: '',
    });
    const viewFriendsString = JSON.stringify(viewFriends, null);
    sendData(viewFriendsString, 'View', ws);
  }
  getHelpMessage() {
    return 'Usage: view_friends';
  }
}

class InviteCommand implements Command {
  description = 'Invite a friend to a channel .';
  useIn = UseIn.channel;
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['invite'], ws);
      }
      return;
    }
    if (!checkValidity('invite', this.expectedArgs, params.length)) {
      return;
    }
    const invite: InviteInfo = InviteInfo.parse({
      channel: getUserOpenChannel(),
      sender: '',
      receiver: params[0],
      action: 'invite',
    });
    const inviteString = JSON.stringify(invite, null);
    sendData(inviteString, 'InviteInfo', ws);
  }
  getHelpMessage() {
    return 'Usage: invite <username of friend>';
  }
}

class AcceptInviteCommand implements Command {
  description = 'Accept an invite from another user.';
  useIn = UseIn.both;
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['accept_invite'], ws);
      }
      return;
    }
    if (!checkValidity('accept_invite', this.expectedArgs, params.length)) {
      return;
    }
    const acceptInvite: InviteInfo = InviteInfo.parse({
      channel: params[0],
      sender: '',
      receiver: '',
      action: 'accept',
    });
    const acceptInviteString = JSON.stringify(acceptInvite, null);
    sendData(acceptInviteString, 'InviteInfo', ws);
  }
  getHelpMessage() {
    return 'Usage: accept_invite <username of friend>';
  }
}

class ViewInvitesCommand implements Command {
  description = 'View all channel invites.';
  useIn = UseIn.both;
  expectedArgs = 0;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['view_invites'], ws);
      }
      return;
    }
    if (!checkValidity('view_invites', this.expectedArgs, params.length)) {
      return;
    }
    const viewInvites: View = View.parse({
      view: 'invites',
      action: '',
      user: '',
      channel: '',
    });
    const viewInvitesString = JSON.stringify(viewInvites, null);
    sendData(viewInvitesString, 'View', ws);
  }
  getHelpMessage() {
    return 'Usage: view_invites';
  }
}

/**
 * Shows all the available
 */
class HelpCommand implements Command {
  description = 'Display all available commands.';
  useIn = UseIn.both;
  execute(params: string[]) {
    const [commandName] = params;
    if (commandName) {
      this.displayCommandHelp(commandName);
    } else {
      this.displayAllCommands();
    }
  }
  getHelpMessage() {
    return 'Usage: help';
  }

  private displayAllCommands() {
    const maxCommandLength = Math.max(...Object.keys(commandRegistry).map((cmd) => cmd.length));
    const filterCommands = (useInCondition: UseIn) =>
      Object.entries(commandRegistry)
        .filter(
          ([_, command]) => command !== undefined && (command.useIn === useInCondition || command.useIn === UseIn.both),
        )
        .forEach(([commandName, command]) => {
          const padding = ' '.repeat(maxCommandLength - commandName.length + 4);
          console.log(' - ', `${commandName}${padding}${command.description}`);
        });

    if (getUserOpenChannel() === undefined) {
      console.log('\n\x1b[1m%s\x1b[0m', 'Available commands in main:');
      filterCommands(UseIn.main);
      console.log('\n\x1b[1m%s\x1b[0m', 'Available commands in channels:');
      filterCommands(UseIn.channel);
    } else {
      console.log('\n\x1b[1m%s\x1b[0m', 'Available commands in channels:');
      filterCommands(UseIn.channel);
    }

    console.log('');
    console.log(`To get more information for a specific command, type '<command name> help'.`);
    console.log('');
  }

  private displayCommandHelp(commandName: string) {
    const command = commandRegistry[commandName];
    if (command) {
      console.log('\n\x1b[1m%s\x1b[0m', `Help for '${commandName}': ${command.description}`);
      if (command.getHelpMessage) {
        console.log(' - ' + command.getHelpMessage() + '\n');
      }
    }
  }
}

/**
 * Looks up the closest message to a given time in current channel.
 */

class LookupMessageCommand implements Command {
  description = 'Looks up the closest messages to a given time in current channel.';
  useIn = UseIn.channel;
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['lookup'], ws);
      }
      return;
    }
    let time = '';
    if (!checkValidityLookup('lookup', this.expectedArgs, params.length, params)) {
      return;
    }
    if (params.length === 1 && params[0] !== undefined) {
      const today = new Date();
      const day = today.getDate();
      const month = today.getMonth() + 1;
      const year = today.getFullYear();

      time = `${day}-${month}-${year} ` + params[0];
    } else if (params.length === 2 && params[1] !== undefined) {
      time = params[1] + ' ' + params[0];
    }

    const channelId = getUserOpenChannel();

    if (channelId === undefined) return;

    const MessageLookupobj: MessageLookup = MessageLookup.parse({
      time: time,
      channel: channelId,
    });
    const messageLookupstr = JSON.stringify(MessageLookupobj, null);
    sendData(messageLookupstr, 'MessageLookup', ws);
  }
  getHelpMessage() {
    return 'Usage: lookup <time: "hh:mm" or "hh:mm:ss"> <date(optional, default is today): "dd-mm-yyyy>';
  }
}

function isValidDate(dateString: string) {
  const regex = /^\d{2}-\d{2}-\d{4}$/;
  return regex.test(dateString);
}

function isValidTimeSec(dateString: string) {
  const regex = /^\d{2}:\d{2}:\d{2}$/;
  return regex.test(dateString);
}

function isValidTime(dateString: string) {
  const regex = /^\d{2}:\d{2}$/;
  return regex.test(dateString);
}

function checkValidityLookup(command: string, expectedArgs: number, paramsLength: number, params: string[]): boolean {
  if (paramsLength > 2 || paramsLength <= 0) {
    console.log(
      `\nThe command 'lookup' requires 1 or 2 parameters, but received %s parameter(s). For more information, type 'lookup help' \n`,
      paramsLength,
    );
    return false;
  } else {
    if (params[0] === undefined) throw new Error('Params are undefined');
    if (!isValidTime(params[0]) && !isValidTimeSec(params[0])) {
      console.log('\nThe first parameter is in the wrong format. For more information, type "lookup help"\n');
      return false;
    } else if (paramsLength === 2 && params[1] !== undefined) {
      if (!isValidDate(params[1])) {
        console.log('\nThe second parameter is in the wrong format. For more information, type "lookup help"\n');
        console.log(params[2]);
        return false;
      } else {
        return true;
      }
    }
    return true;
  }
}

function checkValidity(command: string, expectedArgs: number, paramsLength: number): boolean {
  if (command === 'send' || command === 'send_private') {
    if (paramsLength >= expectedArgs) {
      return true;
    }
  }
  if (paramsLength !== expectedArgs) {
    console.log(
      `\nThe command '${command}' requires %s parameter(s), but received %s parameter(s). For more information, type '${command} help' \n`,
      expectedArgs,
      paramsLength,
    );
    return false;
  }
  return true;
}

export const commandRegistry: Record<string, Command> = {
  create_channel: new CreateChannelCommand(),
  create_encrypted_channel: new CreateEncryptedChannelCommand(),
  join: new JoinChannelCommand(),
  leave: new LeaveChannelCommand(),
  open_channel: new OpenChannelCommand(),
  logout: new LogoutCommand(),
  view_channels: new ViewJoinedChannelsCommand(),
  view_users: new ViewUsersCommand(),
  close_channel: new CloseChannelCommand(),
  send: new SendCommand(),
  send_private: new SendPrivateCommand(),
  send_file: new SendFileCommand(),
  download_file: new DownloadFileCommand(),
  help: new HelpCommand(),
  lookup: new LookupMessageCommand(),
  add_friend: new AddFriendCommand(),
  accept_friend: new AcceptFriendRequestCommand(),
  remove_friend: new RemoveFriendCommand(),
  view_friends: new ViewFriendsCommand(),
  view_requests: new ViewFriendRequestsCommand(),
  invite: new InviteCommand(),
  accept_invite: new AcceptInviteCommand(),
  view_invites: new ViewInvitesCommand(),
};
