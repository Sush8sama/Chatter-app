import ws from './chat-client.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import {
  ChannelInfoSchema,
  MessageInfo,
  LogoutInfo,
  UserInfo,
} from '../help-functions/type-parsing/protocol-types.mjs';

interface Command {
  description: string;
  execute: (params: string[]) => void;
}

class CreateUserCommand implements Command {
  description = 'creates a new user: create_user <username>';
  execute(params: string[]) {
    const newUser: UserInfo = UserInfo.parse({ user: params[0] });
    const userString = JSON.stringify(newUser, null);
    sendData(userString, 'UserInfo', ws);
  }
}

class CreateChannelCommand implements Command {
  description = 'creates a channel: create_channel <channelname> <username>';
  execute(params: string[]) {
    const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
      channelName: params[0],
      channelID: params[0],
      user: '',
      action: 'create',
    });
    const channelString = JSON.stringify(channel, null);
    sendData(channelString, 'ChannelInfoSchema', ws);
  }
}

class JoinChannelCommand implements Command {
  description = 'joins a channel: join <channelname> <username>';
  execute(params: string[]) {
    const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
      channelName: params[0],
      channelID: params[0],
      user: params[1],
      action: 'join',
    });
    const channelString = JSON.stringify(channel, null);
    sendData(channelString, 'ChannelInfoSchema', ws);
  }
}

class LeaveChannelCommand implements Command {
  description = 'leaves a channel: leave <channelname> <username>';
  execute(params: string[]) {
    const channel: ChannelInfoSchema = ChannelInfoSchema.parse({
      channelName: params[0],
      channelID: params[0],
      user: params[1],
      action: 'leave',
    });
    const channelString = JSON.stringify(channel, null);
    sendData(channelString, 'ChannelInfoSchema', ws);
  }
}

class SendCommand implements Command {
  description = 'sends a message in a channel: send <username> <channelname> <message>';
  execute(params: string[]) {
    const message: MessageInfo = MessageInfo.parse({
      M_id: new Date(Date.now()).toUTCString(),
      time: new Date(Date.now()).toUTCString(),
      sender: params[0],
      to: params[1],
      msg: params.splice(3).join(' '),
      channel: params[2],
    });
    const messageString = JSON.stringify(message, null);
    sendData(messageString, 'MessageInfo', ws);
  }
}

class SendFileCommand implements Command {
  description = 'sends a file in a channel: send_file <filepath>';
  execute() {
    console.log('not yet implemented');
  }
}

class LogoutCommand implements Command {
  description = 'logs a user out: logout <username>';
  execute(params: string[]) {
    const logout: LogoutInfo = LogoutInfo.parse(params[0]);
    const logoutString = JSON.stringify(logout, null);
    sendData(logoutString, 'LogoutInfo', ws);
    ws.close();
  }
}

class HelpCommand implements Command {
  description = 'displays all available commands: help';
  execute() {
    console.log('Available commands:');
    for (const commandName in commandRegistry) {
      if (commandName !== undefined) {
        const command = commandRegistry[commandName];
        if (command !== undefined) {
          console.log(' - ', `${commandName}: ${command.description}`);
        }
      }
    }
  }
}

export const commandRegistry: Record<string, Command> = {
  create_user: new CreateUserCommand(),
  create_channel: new CreateChannelCommand(),
  join: new JoinChannelCommand(),
  leave: new LeaveChannelCommand(),
  send: new SendCommand(),
  send_file: new SendFileCommand(),
  logout: new LogoutCommand(),
  help: new HelpCommand(),
};
