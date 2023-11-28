// @author Wouter Lambrecht
// @date 2023-11-20

// File sharing flow:
// 1. Client sends a file to the server
// 2. Server saves the file and sends a message to all clients in the channel
// 3. Client requests the file from the server
// 4. Server sends the file to the client
// 5. Client decodes the file and saves it to disk

import { ReadStream, createReadStream, writeFile } from 'node:fs';
import type { WebSocket } from 'ws';
import path from 'path';
import type { ChannelId, UserId } from '../../protocol/proto.mjs';
import { decode_huffman, encode_huffman } from '../huffman-coding/huffman-code.mjs';
import { MessageInfo, type FileSharing, type RequestFile } from '../type-parsing/protocol-types.mjs';
import { sendData } from '../type-parsing/data-parser.mjs';
import { Query } from '../../database/queries.mjs';
import type { IWebSocket } from '../../protocol/ws-interface.mjs';
import type { ChatServer } from '../../chat-server/chat-server.mjs';
import { getDatabaseDirectory, getProjectDirectory } from '../../database/db-helper.mjs';
import { passwordHash } from '../../Password-Hash/password-hash.mjs';
import { handleMessage } from '../../chat-message/messages.mjs';

export function bytesToString(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('utf8');
}

export function stringToBytes(str: string): Uint8Array {
  return Uint8Array.from(Buffer.from(str));
}

/**
 * Generate a random file ID. 
 * Assumes userId is already unique. 
 * Adds a random number to the end of the userId to ensure uniqueness between files from the same user.
 * @param userId
 * @returns a random file ID.
 */
function generateRandomFileId(userId: UserId): string {
  const hashedUserId = passwordHash(userId).toString();
  return hashedUserId + Math.random().toString().slice(2, 9);
}

/**
 * Client side function. Send a file compressed with Huffman coding to the server.
 * @param userId
 * @param channelId
 * @param filePath
 * @param ws
 */
export async function sendFile(
  channelId: ChannelId,
  filePath: string,
  ws: WebSocket,
) {
  // check if file exists
  const textFileStream: ReadStream | undefined = await new Promise((resolve) => {
    const stream = createReadStream(filePath);
    stream.on('error', () => {
      resolve(undefined);
    });
    stream.on('open', () => {
      resolve(stream);
    });
  });
  if (textFileStream === undefined) {
    console.log('Could not open file');
    return;
  }
  
  const fileName = path.basename(filePath);

  let result; 
  try {
    result = await encode_huffman(textFileStream);
  } catch (error) {
    return;
  }

  const fileSharing: FileSharing = {
    from: '',
    to: channelId,
    fileName,
    fileData: bytesToString(result.data),
    decodeData: bytesToString(result.decode_information),
  };
  sendData(JSON.stringify(fileSharing), 'FileSharing', ws);
}

/**
 * Server side function. Save a shared file and it's metadata to disk.
 * @param fileSharing
 * @param chatServer
 * @returns Error if the file could not be saved, void otherwise.
 */
export async function handleFileUpload(fileSharing: FileSharing, chatServer: ChatServer, ws: IWebSocket) {
  const userId = chatServer.getUserByWs(ws);
  const db = chatServer.db;
  if (userId === undefined) {
    console.log('Could not find user');
    return;
  }
  // save JSON file to server
  const fileId = generateRandomFileId(userId);
  fileSharing.from = userId;
  const res = db.addFile(fileId, fileSharing);
  if (!res) {
    console.log('Could not save file');
    return;
  }
  // send message to all clients in channel
  const message: MessageInfo = MessageInfo.parse({
    M_id: 'message - ' + new Date(Date.now()).toUTCString() + new Date(Date.now()).getMilliseconds(),
    time: new Date(Date.now()).toUTCString(),
    sender: userId,
    msg: `shared ${fileSharing.fileName}, type "download_file ${fileId}" to download the file`,
    channel: fileSharing.to,
    to: '',
  });

  handleMessage(message, db, chatServer);
  db.saveUsersAndChannels();
  console.log('file saved with id: ' + fileId);
}

/**
 * Client side function. Request a file from the server.
 * @param userId
 * @param channelId
 * @param fileID
 * @param ws
 */
export function requestFile(
  fileID: string,
  ws: WebSocket,
) {
  const requestFile: RequestFile = {
    fileID,
  };
  sendData(JSON.stringify(requestFile), 'RequestFile', ws);
}

/**
 * Server side function. Send a shared file to a client.
 * TODO: check user permissions
 * @param requestFile
 * @param ws
 */
export function handleFileRequest(requestFile: RequestFile, chatServer: ChatServer, ws: IWebSocket) {
  const fileId = requestFile.fileID;
  const db = chatServer.db;
  const fileSharing = db.getFile(fileId);
  if (fileSharing === undefined) return;
  sendData(JSON.stringify(fileSharing), 'FileSharing', ws);
}

/**
 * Client side function. Decode a shared file using it's metadata and save decoded file to disk.
 * @param fileSharing
 */
export function handleFileDownload(fileSharing: FileSharing) {
  const binaryFileData = fileSharing.fileData;
  const binaryTree = fileSharing.decodeData;
  const encoded_huffman_type = {
    data: stringToBytes(binaryFileData),
    decode_information: stringToBytes(binaryTree),
  };
  const textFileStream = decode_huffman(encoded_huffman_type);

  // save file to client
  const projectLocation = getProjectDirectory();
  const downloadDirectory = path.join(projectLocation, 'downloads');

  const filePath = path.join(downloadDirectory, fileSharing.fileName);

  writeFile(filePath, textFileStream, (err) => {console.log("File could not be downloaded: ", err);});
}
