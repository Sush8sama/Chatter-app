import * as readline from 'readline';
import { joinChannel } from '../chat-channel/channels.mjs';

interface ChannelJoin {
  email: string;
  channelID: string;
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});
export function readLine() {
  rl.question('', (command) => {
    const commandList: string[] = command.split(' ');
    if (commandList[0] === 'join') {
      const user: string = commandList[2]!;
      const channel: string = commandList[1]!;
      const channelJoin: ChannelJoin = { email: user, channelID: channel };
      joinChannel(channelJoin);
    }
  });
}
