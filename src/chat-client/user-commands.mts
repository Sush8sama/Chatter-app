// @author Luna Mei Baeyens
// @date 2023-11-22

import type { WebSocket } from 'ws';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import {
  ChannelInfoSchema,
  MessageInfo,
  LogoutInfo,
  UserInfo,
  ViewChannel,
  LoginInfo,
} from '../help-functions/type-parsing/protocol-types.mjs';

interface Command {
  description: string;
  execute: (params: string[], ws: WebSocket) => void;
  expectedArgs?: number;
  getHelpMessage?: () => string;
}

/**
 * Creates a new user.
 */
class CreateUserCommand implements Command {
  description = 'Create a new user.';
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['create_user'], ws);
      }
      return;
    }
    if (!checkValidity('create_user', this.expectedArgs, params.length)) {
      return;
    }
    const newUser: UserInfo = UserInfo.parse(params[0]);
    const userString = JSON.stringify(newUser, null);
    sendData(userString, 'UserInfo', ws);
  }
  getHelpMessage() {
    return 'Usage: create_user <username>';
  }
}

/**
 * Creates a new channel.
 */
class CreateChannelCommand implements Command {
  description = 'Create a new channel.';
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
 * View all joined channels.
 */
class ViewJoinedChannelsCommand implements Command {
  description = 'View all joined channels.';
  expectedArgs = 1;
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
    const viewChannel: ViewChannel = ViewChannel.parse(params[0]);
    const viewChannelString = JSON.stringify(viewChannel, null);
    sendData(viewChannelString, 'ViewChannel', ws);
  }
  getHelpMessage() {
    return 'Usage: view_channels <username>';
  }
}

/**
 * Join a channel.
 */
class JoinChannelCommand implements Command {
  description = 'Join a channel.';
  expectedArgs = 2;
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
      user: params[1],
      action: 'join',
    });
    const channelString = JSON.stringify(channel, null);
    sendData(channelString, 'ChannelInfoSchema', ws);
  }
  getHelpMessage() {
    return 'Usage: join <channelname> <username>';
  }
}

/**
 * Leave a channel.
 */
class LeaveChannelCommand implements Command {
  description = 'Leave a channel.';
  expectedArgs = 2;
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
      user: params[1],
      action: 'leave',
    });
    const channelString = JSON.stringify(channel, null);
    sendData(channelString, 'ChannelInfoSchema', ws);
  }
  getHelpMessage() {
    return 'Usage: leave <channelname> <username>';
  }
}

class OpenChannelCommand implements Command {
  description = 'Opens a channel and shows all messages in that channel.';
  expectedArgs = 2;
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
      user: params[1],
      action: 'open',
    });
    const channelString = JSON.stringify(channel, null);
    sendData(channelString, 'ChannelInfoSchema', ws);
  }
  getHelpMessage() {
    return 'Usage: open_channel <channelname> <username>';
  }
}

class CloseChannelCommand implements Command {
  description = 'Closes a channel.';
  expectedArgs = 2;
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
      channelName: params[0],
      channelID: params[0],
      user: params[1],
      action: 'close',
    });
    const channelString = JSON.stringify(channel, null);
    sendData(channelString, 'ChannelInfoSchema', ws);
  }
  getHelpMessage() {
    return 'Usage: close_channel <channelname> <username>';
  }
}

/**
 * Send a message in a channel.
 */
class SendCommand implements Command {
  description = 'Send a message in a channel.';
  expectedArgs = 3;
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
    const message: MessageInfo = MessageInfo.parse({
      M_id: params[1] + ' : ' + new Date(Date.now()).toUTCString() + new Date(Date.now()).getMilliseconds(),
      time: new Date(Date.now()).toUTCString(),
      sender: params[1],
      msg: params.splice(2).join(' '),
      channel: params[0],
      to: '',
    });
    const messageString = JSON.stringify(message, null);
    sendData(messageString, 'MessageInfo', ws);
  }
  getHelpMessage() {
    return 'Usage: send <username> <channelname> <message>';
  }
}

/**
 * Send a private message in a channel.
 */
class SendPrivateCommand implements Command {
  description = 'Send a message in a channel to a specific person.';
  expectedArgs = 4;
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
      M_id: params[0] + ' : ' + new Date(Date.now()).toUTCString() + new Date(Date.now()).getMilliseconds(),
      time: new Date(Date.now()).toUTCString(),
      sender: params[0],
      msg: params.splice(3).join(' '),
      channel: params[2],
      to: params[1],
    });
    const messageString = JSON.stringify(message, null);
    sendData(messageString, 'MessageInfo', ws);
  }
  getHelpMessage() {
    return 'Usage: send_private <username of sender> <usernamer of receiver> <channelname> <message>';
  }
}

/**
 * Send a file in a channel.
 */
class SendFileCommand implements Command {
  description = 'Send a file in a channel.';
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
    console.log('not yet implemented'); //TODO: implementation
  }
  getHelpMessage() {
    return 'Usage: send_file <filepath>';
  }
}

/**
 * Logs a user in (temporarily).
 */
class LoginCommand implements Command {
  description = 'Log a user in.';
  expectedArgs = 1;
  execute(params: string[], ws: WebSocket) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['login'], ws);
      }
      return;
    }
    if (!checkValidity('login', this.expectedArgs, params.length)) {
      return;
    }
    const login: LoginInfo = LoginInfo.parse(params[0]);
    const loginString = JSON.stringify(login, null);
    sendData(loginString, 'LoginInfo', ws);
  }
  getHelpMessage() {
    return 'Usage: login <username>';
  }
}

/**
 * Logs a user out.
 */
class LogoutCommand implements Command {
  description = 'Log a user out.';
  expectedArgs = 1;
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
    const logout: LogoutInfo = LogoutInfo.parse(params[0]);
    const logoutString = JSON.stringify(logout, null);
    sendData(logoutString, 'LogoutInfo', ws);
    ws.close();
  }
  getHelpMessage() {
    return 'Usage: logout <username>';
  }
}

/**
 * Shows all the available
 */
class HelpCommand implements Command {
  description = 'Display all available commands.';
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
    console.log('\n\x1b[1m%s\x1b[0m', 'Available commands:');
    const maxCommandLength = Math.max(...Object.keys(commandRegistry).map((cmd) => cmd.length));
    for (const commandName in commandRegistry) {
      if (commandName !== undefined) {
        const command = commandRegistry[commandName];
        if (command !== undefined) {
          const padding = ' '.repeat(maxCommandLength - commandName.length + 4);
          console.log(' - ', `${commandName}${padding}${command.description}`);
        }
      }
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

function checkValidity(command: string, expectedArgs: number, paramsLength: number): boolean {
  if (command === 'send') {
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
  create_user: new CreateUserCommand(),
  create_channel: new CreateChannelCommand(),
  join: new JoinChannelCommand(),
  leave: new LeaveChannelCommand(),
  open_channel: new OpenChannelCommand(),
  close_channel: new CloseChannelCommand(),
  view_channels: new ViewJoinedChannelsCommand(),
  send: new SendCommand(),
  send_private: new SendPrivateCommand(),
  send_file: new SendFileCommand(),
  login: new LoginCommand(),
  logout: new LogoutCommand(),
  help: new HelpCommand(),
};
