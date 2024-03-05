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
} from './protocol-types.mjs';
import type { IWebSocket } from '../../protocol/ws-interface.mjs';
import type { ChatServer } from '../../chat-server/chat-server.mjs';
import { closeChannel, joinChannel, leaveChannel, openChannel } from '../../chat-channel/channels.mjs';
import { serverLogin, serverRegister } from '../login/server-login.mjs';
import { handleSendMessage, handleSendPrivateMessage } from '../../chat-message/messages.mjs';
import { handleFileDownload, handleFileRequest, handleFileUpload } from '../file-sharing/file-sharing.mjs';
import { messageLookupWithDB } from '../../message-lookup/message-lookup.mjs';
import {
  viewChannels,
  viewChannelsFriends,
  viewFriendRequests,
  viewFriends,
  viewInvites,
  viewUsers,
} from '../../chat-channel/view.mjs';
import { acceptFriend, addFriend, removeFriend, removeRequest } from '../friends/friends.mjs';
import { createChannel } from '../../chat-message/create-channel.mjs';
import { clientLogout } from '../../chat-message/logout.mjs';
import { acceptInvite, inviteUser, removeInvite } from '../../chat-channel/invites.mjs';
import { printUserOpenChannel } from '../../chat-client/chat-client-send-messages.mjs';
import { displayChannelMessage, leaveChannelUI, openChannelUI } from '../../chat-client-ui/ui-channels.mjs';
import { displayFriendViewMessage, displayFriendMessage } from '../../chat-client-ui/ui-friends.mjs';
import { displayInviteViewMessage, displayInviteMessage, inviteChannelUI } from '../../chat-client-ui/ui-invites.mjs';
import { displayLoginMessage } from '../../chat-client-ui/ui-startscreen.mjs';
import {
  enableMessaging,
  getOption,
  getUserOpenChannel,
  loginScreen,
  setUserOpenChannel,
} from '../../chat-client/chat-client.mjs';
import { continueLogin } from '../login/login.mjs';
import { getCurrUserInput } from '../../chat-client-ui/ui-utils.mjs';
import { getBoldMessage, printOnScreenCoördinate, setCursorBottomLeft } from '../../chat-client-ui/ui-commands.mjs';
import { displayMessages } from '../../chat-client-ui/ui-messages.mjs';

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
  if (!isAuthenticated && type !== 'Login' && type !== 'Register' && type !== 'Salt') {
    console.log('User is not authenticated');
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
        // } else if (invite.action === 'remove') {
        // removeInvite(invite, db, ws, chatServer);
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
        await handleSendMessage(message, db, chatServer);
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
      const username = parsed.username;
      db.loadUsersAndChannels();
      const user = db.getUser(username);
      if (user !== undefined) {
        const s: Salt = { username: username, salt: user.salt };
        sendData(JSON.stringify(s), 'Salt', ws);
      } else {
        const s: Salt = { username: username };
        sendData(JSON.stringify(s), 'Salt', ws);
      }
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
          await removeRequest(friend, db, ws, chatServer);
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
      return;
    }
    case 'LoginResponse': {
      const parsed: LoginResponse = LoginResponse.parse(JSON.parse(string));
      if (getOption() === 's') {
        void displayLoginMessage(parsed, ws);
      } else if (getOption() === 't') {
        switch (parsed.goal) {
          case 'login':
            if (parsed.success === true) {
              console.log(`Login succeeded. You are now in main. Type 'help' to see all available commands.\n`);
              enableMessaging(ws);
            } else {
              console.log('Failed to log in. Reason: ' + parsed.message + '\n');
              loginScreen(ws);
            }
            return;
          case 'register':
            if (parsed.success === true) {
              console.log(`Registration succeeded. You are now in main. Type 'help' to see all available commands.\n`);
              enableMessaging(ws);
            } else {
              console.log('Failed to register. Reason: ' + parsed.message + '\n');
              loginScreen(ws);
            }
            return;
        }
      }
      return;
    }
    case 'Salt': {
      const parsed: Salt = Salt.parse(JSON.parse(string));
      if (parsed.salt !== undefined) {
        void continueLogin(parsed.username, parsed.salt, ws);
      } else {
        // user does not exist if salt is undefined
        console.log('User does not exist. Please try again or register if you do not have an account yet.\n');
        loginScreen(ws);
      }
      return;
    }
    case 'ChannelResponse': {
      const parsed: ChannelResponse = ChannelResponse.parse(JSON.parse(string));
      if (getOption() === 's') {
        void displayChannelMessage(parsed, ws);
      } else if (getOption() === 't') {
        switch (parsed.goal) {
          case 'send_private':
            console.log('\r' + parsed.message + '\n');
            process.stdout.write(printUserOpenChannel());
            return;
          case 'channel':
            console.log('\r' + parsed.message + '\n');
            process.stdout.write(printUserOpenChannel());
            return;
          case 'open':
            console.log('\r' + parsed.message + '\n');
            if (parsed.message !== undefined) {
              const tmp = parsed.message.split(' ').pop();
              if (tmp !== undefined && parsed.message.split(' ')[0] !== 'Failed') {
                setUserOpenChannel(tmp.slice(1, tmp.length - 2));
              }
            }
            process.stdout.write(printUserOpenChannel());
            return;
          case 'close':
            console.log('\r' + parsed.message + '\n');
            setUserOpenChannel(undefined);
            process.stdout.write(printUserOpenChannel());
            return;
        }
      }
      return;
    }
    case 'ViewResponse': {
      const parsed: ViewResponse = ViewResponse.parse(JSON.parse(string));
      const list = parsed.list;
      switch (parsed.view) {
        case 'channels_friends': {
          inviteChannelUI(parsed.list, ws);
          break;
        }
        case 'channels': {
          if (parsed.action === 'open_channel') {
            openChannelUI(parsed.list, ws);
          } else if (parsed.action === 'leave_channel') {
            leaveChannelUI(parsed.list, ws);
          } else {
            if (list.length === 0) {
              console.log('\rYou have not joined any channels.');
            } else {
              console.log('\rYou have joined the following channels:');
              for (const channel of list) {
                console.log(' - ' + channel);
              }
            }
            console.log('');
            process.stdout.write(printUserOpenChannel());
          }
          break;
        }
        case 'users': {
          console.log('\rThis channel has the following users:');
          for (const user of list) {
            console.log(' - ' + user);
          }
          console.log('');
          process.stdout.write(printUserOpenChannel());
          break;
        }
        case 'friends': {
          if (getOption() === 's') {
            void displayFriendViewMessage(parsed, ws);
          } else if (getOption() === 't') {
            if (list.length === 0) {
              console.log('\rYou have no friends.');
            } else {
              console.log('\rYou are friends with the following users:');
              for (const channel of list) {
                console.log(' - ' + channel);
              }
            }
            console.log('');
            process.stdout.write(printUserOpenChannel());
          }
          break;
        }
        case 'friend_requests': {
          if (getOption() === 's') {
            void displayFriendViewMessage(parsed, ws);
          } else if (getOption() === 't') {
            if (list.length === 0) {
              console.log('\rYou have no friend requests.');
            } else {
              console.log('\rYou have friend requests from the following users:');
              for (const channel of list) {
                console.log(' - ' + channel);
              }
            }
            console.log('');
            process.stdout.write(printUserOpenChannel());
          }
          break;
        }
        case 'invites': {
          if (getOption() === 's') {
            void displayInviteViewMessage(parsed, ws);
          } else if (getOption() === 't') {
            if (list.length === 0) {
              console.log('\rYou have no invites.');
            } else {
              console.log('\rYou have invites from the following users for the following channels:');
              for (const invite of list) {
                console.log(' - ' + invite);
              }
            }
            console.log('');
            process.stdout.write(printUserOpenChannel());
          }
          break;
        }
      }
      return;
    }
    case 'MessageResponse': {
      const parsed: MessageResponse = MessageResponse.parse(JSON.parse(string));
      if (getOption() === 's') {
        displayMessages(parsed);
      } else if (getOption() === 't') {
        if (parsed.action === 'all' && parsed.channel !== getUserOpenChannel()) {
          console.log('\rYou have a new message in channel \x1b[1m%s\x1b[0m.\n', parsed.channel);
          process.stdout.write(printUserOpenChannel() + getCurrUserInput());
        } else if (parsed.action === 'private' && parsed.channel !== getUserOpenChannel()) {
          console.log('\rYou have a new private message in channel \x1b[1m%s\x1b[0m', parsed.channel);
          process.stdout.write(printUserOpenChannel() + getCurrUserInput());
        } else {
          const messagePadding = process.stdout.columns - (parsed.sender.length + parsed.message.length);
          if (parsed.action === 'all' || parsed.action === 'open') {
            console.log('\n');
          }
          printOnScreenCoördinate(
            0,
            process.stdout.rows - (parsed.action === 'you' ? 1 : 3),
            '\r' +
              (parsed.action === 'you' ? '' : '\n') +
              getBoldMessage(parsed.sender) +
              ' ' +
              parsed.message.padEnd(messagePadding) +
              '\n' +
              (parsed.action === 'you' ? ' '.repeat(process.stdout.columns) : ''),
          );
          if (parsed.action === 'you') {
            console.log('');
          }
          setCursorBottomLeft();
          process.stdout.write(printUserOpenChannel() + getCurrUserInput());
        }
      }
      break;
    }
    case 'MessageLookupResponse': {
      const parsed: MessageLookupResponse = MessageLookupResponse.parse(JSON.parse(string));
      console.log('\x1b[36m', '\rThe message closest to the given time:', '\x1b[0m');
      console.log(parsed[0] + '\n');
      console.log('\x1b[36m', '\rOther messages close to the given time:', '\x1b[0m');
      for (const str of parsed.slice(1)) {
        console.log(str);
      }
      process.stdout.write(printUserOpenChannel());
      return;
    }
    case 'FriendResponse': {
      const parsed: FriendResponse = FriendResponse.parse(JSON.parse(string));
      if (getOption() === 's') {
        void displayFriendMessage(parsed, ws);
      } else if (getOption() === 't') {
        console.log('\r' + parsed.message + '\n');
        process.stdout.write(printUserOpenChannel());
      }
      return;
    }
    case 'InviteResponse': {
      const parsed: InviteResponse = InviteResponse.parse(JSON.parse(string));
      if (getOption() === 's') {
        void displayInviteMessage(parsed, ws);
      } else if (getOption() === 't') {
        console.log('\r' + parsed.message + '\n');
        process.stdout.write(printUserOpenChannel());
      }
      return;
    }
    default: {
      throw new Error('No case implemented for case: ' + type);
    }
  }
}
