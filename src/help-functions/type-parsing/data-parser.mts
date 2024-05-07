// @author Lars Jacobs, Wouter Lambrecht, Hanzhe Wang
// @date 2023-11-13

import { WebSocket, type RawData } from 'ws';
import {
  ChannelInfoSchema,
  Test,
  Login,
  Register,
  typeList,
  LoginResponse,
  MessageInfo,
  ChannelResponse,
  MessageResponse,
  RequestFile,
  MessageLookup,
  MessageLookupResponse,
  FriendInfo,
  View,
  ViewResponse,
  FriendResponse,
  InviteInfo,
  InviteResponse,
  Salt,
  Otk,
  Notification,
  MessageList,
} from './protocol-types.mjs';
import type { IWebSocket } from '../../protocol/ws-interface.mjs';
import type { ChatServer } from '../../chat-server/chat-server.mjs';
import { closeChannel, createChannel, joinChannel, leaveChannel, openChannel } from '../../chat-channel/channels.mjs';
import { getSalt, serverLogin, serverRegister, verifyEmail } from '../login/server-login.mjs';
import { handleSendMessage, handleSendPrivateMessage } from '../../chat-message/messages.mjs';
import { handleFileDownload, handleFileRequest, handleFileUpload } from '../file-sharing/file-sharing.mjs';
import { messageLookupWithDB } from '../../message-lookup/message-lookup.mjs';
import {
  viewAllChannels,
  viewAllUsers,
  viewChannels,
  viewChannelsFriends,
  viewDownloads,
  viewFriendRequests,
  viewFriends,
  viewInvites,
  viewUsers,
} from '../../chat-channel/view.mjs';
import { acceptFriend, addFriend, removeFriend, removeRequest } from '../friends/friends.mjs';
import { clientLogout } from '../../chat-message/logout.mjs';

import { acceptInvite, inviteUser, removeInvite } from '../../chat-channel/invites.mjs';
import { displayChannelMenu, displayChannelMessage, joinChannelUI } from '../../chat-client-ui/ui-channels.mjs';
import { displayFriendViewMessage, displayFriendMessage, sendNewFriend } from '../../chat-client-ui/ui-friends.mjs';

import { displayInviteViewMessage, displayInviteMessage, inviteFriendUI } from '../../chat-client-ui/ui-invites.mjs';
import { displayLoginMessage } from '../../chat-client-ui/ui-startscreen.mjs';
import { continueLogin, getUsername, invalidEmail, retryOtk } from '../login/login.mjs';

import { displayMessageList, displayMessages, displayUsers } from '../../chat-client-ui/ui-messages.mjs';
import { addPublicKeys, getUserOpenChannel, removePublicKeys } from '../../chat-client/chat-client.mjs';
import { displayNotification } from '../../chat-client-ui/ui-notifications.mjs';
import { displayDownloadCompleted, displayDownloadMessage, displaySendFile } from '../../chat-client-ui/ui-files.mjs';
import { displayLookupMessages } from '../../chat-client-ui/ui-lookup.mjs';
import { send_private } from '../../chat-message/private_messages.mjs';
import { friendsList, getCurrentPage, possiblePages } from '../../chat-client-ui/ui-utils.mjs';
import { clearScreen } from '../../chat-client-ui/ui-commands.mjs';

/**
 * Send data to the server or client.
 * Takes a buffer with custom data or a string from zodobject as input (JSON.stringify(zodobject)), string (name of zod object/type) and WebSocket as input.
 */
export function sendData(data: string | Buffer, command: string, ws: WebSocket | IWebSocket): void {
  const typeNumber = typeList.indexOf(command);
  if (typeNumber === -1) throw new Error('type not found for command: ' + command + '');
  const bytes = Buffer.from(data);
  const commandbyte = Buffer.from(String.fromCharCode(typeNumber));
  const dataToSend = Buffer.concat([commandbyte, bytes]);
  ws.send(dataToSend);
}

/**
 * Extract the type and message from the received data.
 * Takes RawData as input.
 */
export function preParseMessage(data: RawData): [string, Uint8Array] {
  const dataBuffer = Array.isArray(data) ? Buffer.concat(data) : Buffer.from(data);
  const bytes = dataBuffer as Uint8Array;
  const firstByte = bytes[0];
  if (firstByte === undefined) {
    throw new Error('undefined firstbyte');
  }
  const typeString = typeList[firstByte];
  if (typeString === undefined) {
    throw new Error('undefined type');
  }
  const endbytes = bytes.slice(1);
  return [typeString, endbytes];
}

/**
 * SERVER-SIDE
 * Parses received data from client according to the correct zodobject.
 * Calls the correct function to handle the data.
 * A ChatServer and IWebSocket can be used if needed.
 */
export async function parseMessageFromClient(
  data: RawData,
  chatServer: ChatServer,
  ws: IWebSocket | WebSocket,
  isAuthenticated: boolean = true,
) {
  const db = chatServer.db;
  const preParsed = preParseMessage(data);
  const [type, bytes] = preParsed;
  if (!isAuthenticated && type !== 'Login' && type !== 'Register' && type !== 'Salt' && type !== 'Otk') {
    console.log('User is not authenticated. Type: ' + type);
    return;
  }
  const string = bytes.toString();
  switch (type) {
    /**
     * Add a case for each zodobject.
     * -> format:
     * case 'ObjectName': {
     *  const parsed = ObjectName.parse(JSON.parse(string));
     *  // call function to handle the data
     *  return;
     * }
     * Don't forget to also add a test for your case in data-parser.spec.mts!
     */
    case 'Test': {
      const parsed = Test.parse(JSON.parse(string));
      // console.log('parsed type Test:', parsed);
      for (const client of chatServer.server.clients) {
        if (client.readyState === WebSocket.OPEN) {
          sendData(JSON.stringify(parsed), 'Test', client);
        }
      }
      ws;
      return parsed;
    }
    case 'FileSharing': {
      void (await handleFileUpload(bytes, chatServer, ws));
      return;
    }
    case 'RequestFile': {
      const parsed = RequestFile.parse(JSON.parse(string));
      await handleFileRequest(parsed, chatServer, ws);
      return;
    }
    case 'ChannelInfoSchema': {
      const channel = ChannelInfoSchema.parse(JSON.parse(string));
      const currUser = chatServer.getUserByWs(ws);
      if (currUser !== undefined) {
        channel.user = currUser;
      }
      switch (channel.action) {
        case 'join':
          await joinChannel(channel, db, ws, chatServer);
          break;
        case 'leave':
          await leaveChannel(channel, db, ws, chatServer);
          break;
        case 'create':
          await createChannel(channel, db, ws);
          break;
        case 'create_encrypted':
          await createChannel(channel, db, ws, true);
          break;
        case 'create_encrypted+InviteOnly':
          await createChannel(channel, db, ws, true, true);
          break;
        case 'create+InviteOnly':
          await createChannel(channel, db, ws, false, true);
          break;
        case 'open':
          await openChannel(channel, db, ws, chatServer);
          break;
        case 'close':
          closeChannel(channel, db, ws);
          break;
      }
      return;
    }
    case 'View': {
      const view: View = View.parse(JSON.parse(string));
      const currUser = chatServer.getUserByWs(ws);
      if (currUser !== undefined) {
        view.user = currUser;
      }
      switch (view.view) {
        case 'users': {
          viewUsers(view, db, ws);
          break;
        }
        case 'channels': {
          viewChannels(view, db, ws);
          break;
        }
        case 'friends': {
          viewFriends(view, db, ws);
          break;
        }
        case 'friend_requests': {
          viewFriendRequests(view, db, ws);
          break;
        }
        case 'invites': {
          viewInvites(view, db, ws);
          break;
        }
        case 'channels_friends': {
          viewChannelsFriends(view, db, ws);
          break;
        }
        case 'downloads': {
          viewDownloads(view, db, ws);
          break;
        }
        case 'allChannels': {
          viewAllChannels(view, db, ws);
          break;
        }
        case 'allUsers': {
          viewAllUsers(view, db, ws);
        }
      }
      return;
    }
    case 'InviteInfo': {
      const invite = InviteInfo.parse(JSON.parse(string));
      const currUser = chatServer.getUserByWs(ws);

      if (currUser !== undefined) {
        invite.sender = currUser;
      }
      if (invite.action === 'invite') {
        await inviteUser(invite, db, ws, chatServer);
      } else if (invite.action === 'accept') {
        await acceptInvite(invite, db, ws, chatServer);
      } else if (invite.action === 'remove') {
        await removeInvite(invite, db, ws);
      }
      return;
    }
    case 'MessageInfo': {
      const message = MessageInfo.parse(JSON.parse(string));
      const currUser = chatServer.getUserByWs(ws);
      if (currUser !== undefined) {
        message.sender = currUser;
      }
      if (message.action === 'send') {
        await handleSendMessage(message, 'send', db, chatServer);
      } else if (message.action === 'send_private') {
        await handleSendPrivateMessage(message, db, chatServer, ws);
      }
      return;
    }
    case 'Login': {
      const parsed = Login.parse(JSON.parse(string));
      await serverLogin(parsed, chatServer, ws, db);
      return;
    }
    case 'Register': {
      const parsed = Register.parse(JSON.parse(string));
      await serverRegister(parsed, chatServer, ws, db);
      return;
    }
    case 'Salt': {
      const parsed: Salt = Salt.parse(JSON.parse(string));
      getSalt(parsed.username, parsed.salt, ws, db);
      return;
    }
    case 'Otk': {
      const parsed: Otk = Otk.parse(JSON.parse(string));
      await verifyEmail(parsed, chatServer, ws, db);
      return;
    }
    case 'LogoutInfo': {
      const user = chatServer.getUserByWs(ws);
      if (user !== undefined) {
        await clientLogout(user, db);
        chatServer.userOffline(user);
      }
      return;
    }
    case 'MessageLookup': {
      const parsed = MessageLookup.parse(JSON.parse(string));
      const currUser = chatServer.getUserByWs(ws);
      if (currUser === undefined) return;
      await messageLookupWithDB(parsed.time, parsed.channel, currUser, db, ws);
      return;
    }
    case 'FriendInfo': {
      const friend = FriendInfo.parse(JSON.parse(string));
      const currUser = chatServer.getUserByWs(ws);
      if (currUser !== undefined) {
        friend.sender = currUser;
      }
      switch (friend.action) {
        case 'add':
          await addFriend(friend, db, ws, chatServer);
          break;
        case 'accept':
          await acceptFriend(friend, db, ws, chatServer);
          break;
        case 'remove':
          await removeFriend(friend, db, ws, chatServer);
          break;
        case 'remove_request':
          await removeRequest(friend, db, ws);
          break;
        case 'send_private_message':
          await send_private(friend, db, ws, chatServer, false);
          break;
      }
      return;
    }
    default: {
      throw new Error('No case implemented for case: ' + type);
    }
  }
}

/**
 * CLIENT-SIDE
 * Parses received data from server according to the correct zodobject.
 * Calls the correct function to handle the data.
 * A WebSocket can be used if needed.
 */
export function parseMessageFromServer(data: RawData, ws: WebSocket): string | void {
  const preParsed = preParseMessage(data);
  const [type, bytes] = preParsed;
  const string = bytes.toString();
  switch (type) {
    /**
     * Add a case for each zodobject.
     * -> format:
     * case 'ObjectName': {
     *  const parsed = ObjectName.parse(JSON.parse(string));
     *  // call function to handle the data
     *  return;
     * }
     */
    case 'Test': {
      const parsed = Test.parse(JSON.parse(string));
      // console.log('parsed (on client) type Test:', parsed);
      ws;
      return parsed.data.toString();
    }
    case 'FileSharing': {
      handleFileDownload(bytes);
      void displayDownloadCompleted(ws);
      return;
    }
    case 'LoginResponse': {
      const parsed: LoginResponse = LoginResponse.parse(JSON.parse(string));
      if (parsed.username !== undefined) {
        console.log(parsed.message);
        void retryOtk(parsed.username, ws);
      } else void displayLoginMessage(parsed, ws);
      return;
    }
    case 'Salt': {
      const parsed: Salt = Salt.parse(JSON.parse(string));
      if (parsed.salt !== undefined) {
        void continueLogin(parsed.username, parsed.salt, ws);
      } else {
        void invalidEmail(ws);
      }
      break;
    }
    case 'ChannelResponse': {
      const parsed: ChannelResponse = ChannelResponse.parse(JSON.parse(string));
      // if ((parsed.goal === 'join' || parsed.goal === 'leave') && getUserOpenChannel() === undefined) {
      //   displayNotification(parsed, ws);
      //   if (parsed.data !== undefined && parsed.data !== null) {
      //     // TODO: zod?
      //     const publicKeys = JSON.parse(parsed.data) as Map<string, string>;
      //     if (parsed.message !== undefined) {
      //       const userHasLeft = parsed.message.includes('left channel');
      //       if (userHasLeft) {
      //         removePublicKeys(publicKeys);
      //       } else {
      //         addPublicKeys(publicKeys);
      //       }
      //     }
      //   }
      // } else {
      void displayChannelMessage(parsed, ws);
      // }
      return;
    }
    case 'ViewResponse': {
      const parsed: ViewResponse = ViewResponse.parse(JSON.parse(string));
      const list = parsed.list;
      switch (parsed.view) {
        case 'channels_friends': {
          inviteFriendUI(parsed.action, parsed.list, ws);
          break;
        }
        case 'channels': {
          if (parsed.action === 'allChannels') {
            joinChannelUI(list, ws);
          } else if (parsed.action === 'channels') {
            displayChannelMenu(list, ws);
          }
          break;
        }
        case 'users': {
          displayUsers(list, parsed.action, ws);
          break;
        }
        case 'friends': {
          void displayFriendViewMessage(parsed, ws);
          break;
        }
        case 'friend_requests': {
          void displayFriendViewMessage(parsed, ws);
          break;
        }
        case 'invites': {
          void displayInviteViewMessage(parsed, ws);
          break;
        }
        case 'downloads': {
          void displayDownloadMessage(parsed, ws);
          break;
        }
        case 'allUsers': {
          sendNewFriend(list, ws);
        }
      }
      return;
    }
    case 'MessageResponse': {
      const parsed: MessageResponse = MessageResponse.parse(JSON.parse(string));
      if ((getUserOpenChannel() === undefined || getUserOpenChannel() !== parsed.channel) && parsed.goal === 'send') {
        if (parsed.channel.length > 20) {
          const tmp = parsed.channel.split('privateprivateprivate')[0];
          if (tmp !== undefined) {
            let tmp2 = tmp.split(getUsername())[0];
            if (tmp2 === '') {
              tmp2 = tmp.split(getUsername())[1];
            }
            if (tmp2 !== undefined) {
              parsed.channel = (tmp2 + '$').padEnd(21, ' ');
            }
          }
        }
        const notification: Notification = {
          type: 'message',
          action: 'message',
          channel: parsed.channel,
          user: '',
        };
        displayNotification(notification, ws);
      } else if (
        (parsed.goal === 'send' && getUserOpenChannel() === parsed.channel) ||
        parsed.goal === 'open' ||
        (parsed.goal === 'files' && getUserOpenChannel() !== undefined)
      ) {
        clearScreen();
        displayMessages(parsed, ws);
      } else if (parsed.goal === 'files' && getUserOpenChannel() === undefined) {
        void displaySendFile(parsed, ws);
      }
      break;
    }
    case 'MessageList': {
      const parsed: MessageList = MessageList.parse(JSON.parse(string));
      const message = parsed.list[0];
      if (message !== undefined) {
        if (
          ((getUserOpenChannel() !== message.channel && getUserOpenChannel() !== undefined) ||
            getCurrentPage() !== possiblePages.OPENCHANNEL) &&
          message.goal !== 'open'
        ) {
          const notification: Notification = {
            type: 'message',
            action: 'message',
            channel: message.channel,
            user: '',
          };
          displayNotification(notification, ws);
        } else {
          displayMessageList(parsed, true);
        }
      }
      break;
    }
    case 'MessageLookupResponse': {
      const parsed: MessageLookupResponse = MessageLookupResponse.parse(JSON.parse(string));
      void displayLookupMessages(parsed, ws);
      break;
    }
    case 'FriendResponse': {
      const parsed: FriendResponse = FriendResponse.parse(JSON.parse(string));
      // if (parsed.goal === 'add') {
      //   displayNotification(parsed, ws);
      // } else if (parsed.goal === 'accept' || parsed.goal === 'remove') {
      //   viewAllFriends(ws);
      // } else {
      if (parsed.goal === 'removeFriend' && parsed.isSucces) {
        const index = friendsList.indexOf(parsed.message);
        if (index !== -1) {
          friendsList.splice(index, 1);
        }
      }
      void displayFriendMessage(parsed, ws);
      // }
      return;
    }
    case 'InviteResponse': {
      const parsed: InviteResponse = InviteResponse.parse(JSON.parse(string));
      // if (parsed.goal === 'inviteFriend') {
      //   displayNotification(parsed, ws);
      // } else {
      void displayInviteMessage(parsed, ws);
      // }
      return;
    }
    case 'Notification': {
      const parsed: Notification = Notification.parse(JSON.parse(string));
      if ((parsed.action === 'accept' || parsed.action === 'remove') && parsed.type === 'friend') {
        if (getCurrentPage() === possiblePages.FRIENDS) {
          if (parsed.action === 'accept') {
            if (friendsList.indexOf(parsed.user) === -1) {
              friendsList.push(parsed.user);
            }
          } else if (parsed.action === 'remove') {
            const index = friendsList.indexOf(parsed.user);
            if (index !== -1) {
              friendsList.splice(index, 1);
            }
          }
        }
      } else {
        if (parsed.data !== undefined && parsed.data !== null && parsed.type === 'channel') {
          // TODO: zod?
          const publicKeys = JSON.parse(parsed.data) as Map<string, string>;
          if (parsed.action === 'leave') {
            removePublicKeys(publicKeys);
          } else {
            addPublicKeys(publicKeys);
          }
        }
        displayNotification(parsed, ws);
      }
      return;
    }
    default: {
      throw new Error('No case implemented for case: ' + type);
    }
  }
}
