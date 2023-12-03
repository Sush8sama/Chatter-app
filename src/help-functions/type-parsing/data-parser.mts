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
  ViewChannel,
  ViewChannelResponse,
  MessageResponse,
  RequestFile,
  ViewUsers,
  ViewUsersResponse,
  MessageLookup,
  MessageLookupResponse,
  FriendInfo,
  ViewFriends,
  ViewFriendRequests,
  FriendResponse,
  ViewFriendsResponse,
  ViewFriendRequestResponse,
} from './protocol-types.mjs';
import type { IWebSocket } from '../../protocol/ws-interface.mjs';
import type { ChatServer } from '../../chat-server/chat-server.mjs';
import { closeChannel, joinChannel, leaveChannel, openChannel } from '../../chat-channel/channels.mjs';
import { serverLogin, serverRegister } from '../login/login.mjs';
import { handleSendMessage, handleSendPrivateMessage } from '../../chat-message/messages.mjs';
import { handleFileDownload, handleFileRequest, handleFileUpload } from '../file-sharing/file-sharing.mjs';
import { viewChannels, viewUsers } from '../../chat-channel/view-channels-users.mjs';
import { messageLookupWithDB } from '../../message-lookup/message-lookup.mjs';
import { json } from 'stream/consumers';
import {
  viewChannels,
  viewFriendRequests,
  viewFriends,
  viewUsers,
} from '../../chat-channel/view-channels-users-friends.mjs';
import { acceptFriend, addFriend, removeFriend } from '../friends/friends.mjs';
import { createChannel } from '../../chat-message/create-channel.mjs';
import { clientLogout } from '../../chat-message/logout.mjs';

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
export function parseMessageFromClient(data: RawData, chatServer: ChatServer, ws: IWebSocket | WebSocket) {
  const db = chatServer.db;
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
      void handleFileUpload(bytes, chatServer, ws);
      return;
    }
    case 'RequestFile': {
      const parsed = RequestFile.parse(JSON.parse(string));
      handleFileRequest(parsed, chatServer, ws);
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
          joinChannel(channel, db, ws, chatServer);
          break;
        case 'leave':
          leaveChannel(channel, db, ws, chatServer);
          break;
        case 'create':
          createChannel(channel, db, ws);
          break;
        case 'open':
          openChannel(channel, db, ws, chatServer);
          break;
        case 'close':
          closeChannel(channel, db, ws);
          break;
      }
      return;
    }
    case 'ViewUsers': {
      const viewUser: ViewUsers = ViewUsers.parse(JSON.parse(string));
      viewUsers(viewUser, db, ws);
      return;
    }
    case 'ViewChannel': {
      let viewChannel: ViewChannel = ViewChannel.parse(JSON.parse(string));
      const currUser = chatServer.getUserByWs(ws);
      if (currUser !== undefined) {
        viewChannel = currUser;
      }
      viewChannels(viewChannel, db, ws);
      return;
    }
    case 'MessageInfo': {
      const message = MessageInfo.parse(JSON.parse(string));
      const currUser = chatServer.getUserByWs(ws);
      if (currUser !== undefined) {
        message.sender = currUser;
      }
      if (message.action === 'send') {
        handleSendMessage(message, db, chatServer);
      } else if (message.action === 'send_private') {
        handleSendPrivateMessage(message, db, chatServer, ws);
      }
      return;
    }
    case 'Login': {
      const parsed = Login.parse(JSON.parse(string));
      serverLogin(parsed, chatServer, ws, db);
      return;
    }
    case 'Register': {
      const parsed = Register.parse(JSON.parse(string));
      serverRegister(parsed, chatServer, ws, db);
      return;
    }
    case 'LogoutInfo': {
      const user = chatServer.getUserByWs(ws);
      if (user !== undefined) {
        clientLogout(user, db);
        chatServer.userOffline(user);
      }
      return;
    }
    case 'MessageLookup': {
      const parsed = MessageLookup.parse(JSON.parse(string));
      messageLookupWithDB(parsed.time, parsed.channel, db, ws);
    case 'FriendInfo': {
      const friend = FriendInfo.parse(JSON.parse(string));
      const currUser = chatServer.getUserByWs(ws);
      if (currUser !== undefined) {
        friend.sender = currUser;
      }
      switch (friend.action) {
        case 'add':
          addFriend(friend, db, ws, chatServer);
          break;
        case 'accept':
          acceptFriend(friend, db, ws, chatServer);
          break;
        case 'remove':
          removeFriend(friend, db, ws, chatServer);
          break;
      }
      return;
    }
    case 'ViewFriends': {
      let viewFriendsUser: ViewFriends = ViewFriends.parse(JSON.parse(string));
      const currUser = chatServer.getUserByWs(ws);
      if (currUser !== undefined) {
        viewFriendsUser = currUser;
      }
      viewFriends(viewFriendsUser, db, ws);
      return;
    }
    case 'ViewFriendRequests': {
      let viewFriendRequestsUser: ViewFriendRequests = ViewFriendRequests.parse(JSON.parse(string));
      const currUser = chatServer.getUserByWs(ws);
      if (currUser !== undefined) {
        viewFriendRequestsUser = currUser;
      }
      viewFriendRequests(viewFriendRequestsUser, db, ws);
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
      const tmp = parsed.goal + '$$' + parsed.success + '$$' + parsed.message;
      return tmp;
    }
    case 'ChannelResponse': {
      const parsed: ChannelResponse = ChannelResponse.parse(JSON.parse(string));
      const tmp: string = parsed.goal + '$$' + parsed.message;
      return tmp;
    }
    case 'ViewChannelResponse': {
      const parsed: ViewChannelResponse = ViewChannelResponse.parse(JSON.parse(string));
      let tmp: string = 'ViewChannelResponse$$';
      for (const channel of parsed) {
        tmp += channel + '$$';
      }
      return tmp;
    }
    case 'ViewUsersResponse': {
      const parsed: ViewUsersResponse = ViewUsersResponse.parse(JSON.parse(string));
      let tmp: string = 'ViewUsersResponse$$';
      for (const user of parsed) {
        tmp += user + '$$';
      }
      return tmp;
    }
    case 'MessageResponse': {
      const parsed: MessageResponse = MessageResponse.parse(JSON.parse(string));
      const tmp: string =
        'MessageResponse$$' + parsed.action + '$$' + parsed.sender + '$$' + parsed.channel + '$$' + parsed.message;
      return tmp;
    }
    case 'MessageLookupResponse': {
      const parsed: MessageLookupResponse = MessageLookupResponse.parse(JSON.parse(string));
      let parsedStr = '';
      for (const str of parsed) {
        parsedStr += '$$' + str;
      }

      return 'MessageLookupResponse' + parsedStr;
    case 'FriendResponse': {
      const parsed: FriendResponse = FriendResponse.parse(JSON.parse(string));
      const tmp: string = 'FriendResponse$$' + parsed.message;
      return tmp;
    }
    case 'ViewFriendsResponse': {
      const parsed: ViewFriendsResponse = ViewFriendsResponse.parse(JSON.parse(string));
      let tmp: string = 'ViewFriendsResponse$$';
      for (const user of parsed) {
        tmp += user + '$$';
      }
      return tmp;
    }
    case 'ViewFriendRequestResponse': {
      const parsed: ViewFriendRequestResponse = ViewFriendRequestResponse.parse(JSON.parse(string));
      let tmp: string = 'ViewFriendRequestResponse$$';
      for (const user of parsed) {
        tmp += user + '$$';
      }
      return tmp;
    }
    default: {
      throw new Error('No case implemented for case: ' + type);
    }
  }
}
