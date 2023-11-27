// @author Lars Jacobs, Wouter Lambrecht, Hanzhe Wang
// @date 2023-11-13

import { WebSocket, type RawData } from 'ws';
import {
  ChannelInfoSchema,
  FileSharing,
  Test,
  Login,
  Register,
  typeList,
  LoginResponse,
  MessageInfo,
  ChannelResponse,
  LogoutInfo,
  UserInfo,
  ViewChannel,
  ViewChannelResponse,
} from './protocol-types.mjs';
import type { IWebSocket } from '../../protocol/ws-interface.mjs';
import type { ChatServer } from '../../chat-server/chat-server.mjs';
import { joinChannel, leaveChannel } from '../../chat-channel/channels.mjs';
import { serverLogin, serverRegister } from '../login/login.mjs';
import { handleMessage } from '../../chat-message/messages.mjs';
import { Query } from '../../database/queries.mjs';
import { clientLogout } from '../../chat-message/logout.mjs';
import { createUser } from '../../chat-message/create-user.mjs';
import { createChannel } from '../../chat-message/create-channel.mjs';
import { viewChannels } from '../../chat-channel/view-channels.mjs';
import path from 'path';

/**
 * Send data to the server or client.
 * Takes string from zodobject as input (JSON.stringify(zodobject)), string (name of zod object/type) and WebSocket as input.
 */
export function sendData(objectString: string, command: string, ws: WebSocket | IWebSocket): void {
  const typeNumber = typeList.indexOf(command);
  if (typeNumber === -1) throw new Error('type not found for command: ' + command + '');
  const bytes = Buffer.from(objectString);
  const commandbyte = Buffer.from(String.fromCharCode(typeNumber));
  const dataToSend = Buffer.concat([commandbyte, bytes]);
  ws.send(dataToSend);
}

/**
 * Extract the type and message from the received data.
 * Takes RawData as input.
 */
export function preParseMessage(data: RawData): [string, string] {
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
  const string = endbytes.toString();
  return [typeString, string];
}

/**
 * SERVER-SIDE
 * Parses received data from client according to the correct zodobject.
 * Calls the correct function to handle the data.
 * A ChatServer and IWebSocket can be used if needed.
 */
export function parseMessageFromClient(data: RawData, chatServer: ChatServer, ws: IWebSocket | WebSocket) {
  //location adjusted to urrent running folder as long as it is root or lower
  const projectLocation = path.resolve('.').split('team-07')[0];
  if (projectLocation === undefined) throw new Error('Project location not found');
  const clientChannelsPath = path.join(projectLocation, 'team-07', 'database-files', 'database-clients-channels.json');
  const messagesPath = path.join(projectLocation, 'team-07', 'database-files', 'database-messages');
  const filesPath = path.join(projectLocation, 'team-07', 'database-files', 'database-shared-files');
  const db = new Query(clientChannelsPath, messagesPath, filesPath);
  const preParsed = preParseMessage(data);
  const [type, string] = preParsed;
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
      const parsed = FileSharing.parse(JSON.parse(string));
      // console.log('parsed type FileSharing:', parsed); //replace with function
      parsed;
      return;
    }
    case 'UserInfo': {
      const parsed = UserInfo.parse(JSON.parse(string));
      console.log(parsed);
      createUser(parsed, db);
      return;
    }
    case 'ChannelInfoSchema': {
      const channel = ChannelInfoSchema.parse(JSON.parse(string));
      switch (channel.action) {
        case 'join':
          joinChannel(channel, db, ws);
          break;
        case 'leave':
          leaveChannel(channel, db, ws);
          break;
        case 'create':
          createChannel(channel, db, ws);
          break;
        case 'open':
          openChannel(channel, db, ws);
          break;
        case 'close':
          closeChannel(channel, db, ws);
          break;
        case 'test':
          channel;
          break;
      }
      return;
    }
    case 'ViewChannel': {
      const viewChannel: ViewChannel = ViewChannel.parse(JSON.parse(string));
      viewChannels(viewChannel, db, ws);
      return;
    }
    case 'MessageInfo': {
      const message = MessageInfo.parse(JSON.parse(string));
      handleMessage(message, db);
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
      const logout = LogoutInfo.parse(JSON.parse(string));
      const logoutInfo: Login = { userID: logout, ws: ws };
      clientLogout(logout, db);
      removeActiveUser(logoutInfo);
      return;
    }
    case 'LoginInfo': {
      const login: LoginInfo = LoginInfo.parse(JSON.parse(string));
      const currUser: Login = { userID: login, ws: ws };
      addActiveUser(currUser);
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
  const [type, string] = preParsed;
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
      const parsed = FileSharing.parse(JSON.parse(string));
      // console.log('parsed type FileSharing:', parsed); //replace with function
      parsed;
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
    case 'MessageResponse': {
      const parsed: MessageResponse = MessageResponse.parse(JSON.parse(string));
      const tmp: string =
        'MessageResponse$$' + parsed.action + '$$' + parsed.sender + '$$' + parsed.channel + '$$' + parsed.message;
      return tmp;
    }
    default: {
      throw new Error('No case implemented for case: ' + type);
    }
  }
}
