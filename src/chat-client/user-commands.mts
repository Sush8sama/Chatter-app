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
  getHelpMessage?: () => string;
}

class CreateUserCommand implements Command {
  description = 'Create a new user.';
  execute(params: string[]) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['create_user']);
      }
      return;
    }
    const newUser: UserInfo = UserInfo.parse({ user: params[0] });
    const userString = JSON.stringify(newUser, null);
    sendData(userString, 'UserInfo', ws);
  }
  getHelpMessage() {
    return 'Usage: create_user <username>';
  }
}

class CreateChannelCommand implements Command {
  description = 'Create a new channel.';
  execute(params: string[]) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['create_channel']);
      }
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
    return 'Usage: create_channel <channelname> <username>';
  }
}

class JoinChannelCommand implements Command {
  description = 'Join a channel.';
  execute(params: string[]) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['join']);
      }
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

class LeaveChannelCommand implements Command {
  description = 'Leave a channel.';
  execute(params: string[]) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['leave']);
      }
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

class SendCommand implements Command {
  description = 'Send a message in a channel.';
  execute(params: string[]) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['send']);
      }
      return;
    }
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
  getHelpMessage() {
    return 'Usage: send <username> <channelname> <message>';
  }
}

class SendFileCommand implements Command {
  description = 'Send a file in a channel.';
  execute(params: string[]) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['send_file']);
      }
      return;
    }
    console.log('not yet implemented');
  }
  getHelpMessage() {
    return 'Usage: send_file <filepath>';
  }
}

class LogoutCommand implements Command {
  description = 'Log a user out.';
  execute(params: string[]) {
    if (params[0] === 'help') {
      const commandHandler = commandRegistry['help'];
      if (commandHandler) {
        commandHandler.execute(['logout']);
      }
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
    console.log('To get more information for a specific command, type "<command name> help".');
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
