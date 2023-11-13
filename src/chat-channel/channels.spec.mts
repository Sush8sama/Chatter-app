// @author Luna Mei Baeyens, Joran Dams
// @date 2023-11-13

import { it, describe, expect } from 'vitest';
import { userInput, joinChannel, leaveChannel } from './channels.mjs';
import type { Channels, ChannelInfo } from './channels.mjs';
import { allChannels } from './channels.mjs';

describe('JoinChannel', () => {
  it('creates channel when doesn"t exist yet', () => {
    const newChannel: ChannelInfo = { email: 'jorandams@idk.com', channelID: 'channel2', action: 'join' };
    const expectedChannels: Channels = {
      channels: [{ channelID: 'channel2', users: ['jorandams@idk.com'], messageID: [] }],
    };
    joinChannel(newChannel);
    expect(allChannels).toEqual(expectedChannels);
  });
});
