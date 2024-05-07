// @author Luna Mei Baeyens
// @date 2023-12-03

import type { ChatServer } from '../chat-server/chat-server.mjs';
import type { Query } from '../database/queries.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import type { InviteInfo, InviteResponse, Notification } from '../help-functions/type-parsing/protocol-types.mjs';
import type { IWebSocket } from '../protocol/ws-interface.mjs';
import { joinChannel, type ChannelInfo } from './channels.mjs';

export async function inviteUser(request: InviteInfo, db: Query, ws: IWebSocket, cs: ChatServer) {
  db.loadUsersAndChannels();
  let response: InviteResponse = {
    goal: 'invite',
    message: ``,
    isSucces: false,
  };
  const sender = db.getUser(request.sender);
  const receiver = db.getUser(request.receiver);
  const channel = db.getChannel(request.channel);
  if (receiver === undefined) {
    response.message = `Failed to send invite to user '${request.receiver}'. Reason: user does not exist.`;
    sendData(JSON.stringify(response), 'InviteResponse', ws);
  } else if (receiver.channels.indexOf(request.channel) > -1) {
    response = {
      goal: 'invite',
      message: `Failed to send invite to user '${request.receiver}'. Reason: user already in channel.`,
      isSucces: false,
    };
    sendData(JSON.stringify(response), 'InviteResponse', ws);
  } else if (sender !== undefined && receiver.friends.indexOf(sender.user) === -1) {
    response.message = `Failed to send invite to user '${request.receiver}'. Reason: you and '${request.receiver}' are not friends.`;
    sendData(JSON.stringify(response), 'InviteResponse', ws);
  } else if (sender !== undefined && channel !== undefined) {
    if (receiver.invites !== undefined) {
      const invites = receiver.invites;
      if (invites.filter((invite) => invite.channel === channel.name).length !== 0) {
        response.message = `Failed to send invite to user '${request.receiver}'. Reason: someone already sent an invite.`;
      } else {
        const invite = { user: sender.user, channel: channel.id };
        receiver.invites.push(invite);
        db.updateUser(receiver);
        await db.saveUsersAndChannels();
        response.message = `Succesfully sent invite to '${request.receiver}'.`;
      }
    }
    const invite = { user: sender.user, channel: channel.id };
    receiver.invites = [];
    receiver.invites.push(invite);
    db.updateUser(receiver);
    await db.saveUsersAndChannels();
    response = {
      goal: 'invite',
      message: request.channel,
      isSucces: true,
    };
    sendInviteToFriend(request, db, cs);
    sendData(JSON.stringify(response), 'InviteResponse', ws);
  }
}

export async function acceptInvite(request: InviteInfo, db: Query, ws: IWebSocket, cs: ChatServer) {
  db.loadUsersAndChannels();
  let response: InviteResponse;
  const sender = db.getUser(request.sender);
  if (sender !== undefined) {
    let channel = sender.invites.filter((invite) => invite.channel === request.channel)[0];
    if (channel === undefined) {
      channel = sender.invites.filter((invite) => invite.channel === request.channel + 'InviteOnly'.repeat(3))[0];
    }
    if (channel !== undefined) {
      request.receiver = channel.user;
    }
  }
  const receiver = db.getUser(request.receiver);
  const channel = db.getChannel(request.channel);
  if (receiver === undefined) {
    response = {
      goal: 'accept',
      message: `Failed to accept invite for channel '${request.channel}'. Reason: user does not exist.`,
      isSucces: false,
    };
    sendData(JSON.stringify(response), 'InviteResponse', ws);
  } else if (channel === undefined) {
    response = {
      goal: 'accept',
      message: `Failed to accept invite for channel '${request.channel}'. Reason: channel does not exist.`,
      isSucces: false,
    };
    sendData(JSON.stringify(response), 'InviteResponse', ws);
  } else if (sender !== undefined) {
    const wasInvited = sender.invites.filter((invite) => invite.channel === channel.id);
    if (wasInvited.length === 0) {
      response = {
        goal: 'accept',
        message: `Failed to accept invite for channel '${request.channel}'. Reason: nobody sent you an invite for channel '${request.channel}'.`,
        isSucces: false,
      };
      sendData(JSON.stringify(response), 'InviteResponse', ws);
    } else if (wasInvited[0] !== undefined) {
      sender.invites.splice(sender.invites.indexOf(wasInvited[0], 0), 1);
      db.updateUser(sender);
      await db.saveUsersAndChannels();
      response = {
        goal: 'accept',
        message: `You accepted the invite for channel '${request.channel}'.`,
        isSucces: true,
      };
      const channelInfo: ChannelInfo = {
        channelName: channel.name,
        channelID: channel.id,
        user: sender.user,
        action: 'join',
      };
      await joinChannel(channelInfo, db, ws, cs);
      return;
    }
  }
}

export async function removeInvite(request: InviteInfo, db: Query, ws: IWebSocket) {
  db.loadUsersAndChannels();
  let response: InviteResponse;
  const sender = db.getUser(request.sender); // the one that wants to remove the invite
  if (sender !== undefined) {
    const channel = sender.invites.filter((invite) => invite.channel === request.channel)[0];
    if (channel !== undefined) {
      request.receiver = channel.user; // the one that sent the invite
    }
  }
  const channel = db.getChannel(request.channel);
  if (channel === undefined) {
    response = {
      goal: 'remove',
      message: `Failed to remove invite for channel '${request.channel}'. Reason: channel does not exist.`,
      isSucces: false,
    };
    sendData(JSON.stringify(response), 'InviteResponse', ws);
  } else if (sender !== undefined) {
    const wasInvited = sender.invites.filter((invite) => invite.channel === channel.id);
    if (wasInvited.length === 0) {
      response = {
        goal: 'remove',
        message: `Failed to remove invite for channel '${request.channel}'. Reason: nobody sent you an invite for channel '${request.channel}'.`,
        isSucces: false,
      };
      sendData(JSON.stringify(response), 'InviteResponse', ws);
    } else if (wasInvited[0] !== undefined) {
      sender.invites.splice(sender.invites.indexOf(wasInvited[0], 0), 1);
      db.updateUser(sender);
      await db.saveUsersAndChannels();
      response = {
        goal: 'remove',
        message: `You removed the invite for channel '${request.channel}'.`,
        isSucces: true,
      };
      sendData(JSON.stringify(response), 'InviteResponse', ws);
      return;
    }
  }
}

function sendInviteToFriend(request: InviteInfo, db: Query, chatServer: ChatServer) {
  db.loadUsersAndChannels();
  // let message = '';
  if (request.action === 'invite') {
    // message = `'${request.sender}' sent you an invite to join channel '${request.channel}'.`;
    // const response: InviteResponse = {
    //   goal: 'inviteFriend',
    //   message: message,
    //   isSucces: true,
    // };

    const response: Notification = {
      channel: request.channel,
      type: 'invite',
      action: 'inviteFriend',
      user: request.sender,
    };

    const client_ws = chatServer.getUserById(request.receiver);
    if (client_ws !== undefined) {
      sendData(JSON.stringify(response), 'Notification', client_ws);
    }
  }
}
