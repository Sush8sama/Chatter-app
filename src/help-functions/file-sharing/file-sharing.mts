// @author Wouter Lambrecht
// @date 2023-11-28

// File sharing flow:
// 1. Client sends a file to the server
// 2. Server saves the file and sends a message to all clients in the channel
// 3. Client requests the file from the server
// 4. Server sends the file to the client
// 5. Client decodes the file and saves it to disk

import { ReadStream, createReadStream, writeFileSync } from 'node:fs';
import type { WebSocket } from 'ws';
import path from 'path';
import type { ChannelId } from '../../protocol/proto.mjs';
import { decode_huffman, encode_huffman, type encoded_huffman_type } from '../huffman-coding/huffman-code.mjs';
import { MessageInfo, FileSharing, type RequestFile } from '../type-parsing/protocol-types.mjs';
import { sendData } from '../type-parsing/data-parser.mjs';
import type { IWebSocket } from '../../protocol/ws-interface.mjs';
import type { ChatServer } from '../../chat-server/chat-server.mjs';
import { generateRandomFileId, getProjectDirectory } from '../../database/db-helper.mjs';
import { handleMessage } from '../../chat-message/messages.mjs';

/**
 * Convert a byte list to a string.
 */
export function bytesToString(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('utf8');
}

/**
 * Convert a string to a byte list.
 */
export function stringToBytes(str: string): Uint8Array {
  return Uint8Array.from(Buffer.from(str));
}

/**
 * Generate a byte list containing the file metadata, the file decode information and the file encoded data.
 * Byte format:
 * 0: json string length
 * 1-x: json string
 * x-y: decode info
 * y-end: file data
 */
export function createByteFormat(
  channelId: string,
  fileName: string,
  encoded_huffman_type: encoded_huffman_type,
): Buffer {
  const decodeInfoLength = encoded_huffman_type.decode_information.length;
  const fileSharing: FileSharing = {
    from: '',
    to: channelId,
    fileName: fileName,
    decodeBitLength: decodeInfoLength,
  };
  const jsonString = JSON.stringify(fileSharing);
  const jsonStringBytes = stringToBytes(jsonString);
  const jsonStringLength = jsonStringBytes.length;
  const result = Buffer.concat([
    new Uint8Array([jsonStringLength]),
    jsonStringBytes,
    encoded_huffman_type.decode_information,
    encoded_huffman_type.data,
  ]);
  return result;
}

/**
 * Extract the file metadata, the file decode information and the file encoded data from a byte list.
 */
export function parseByteFormat(byteFormat: Uint8Array): [FileSharing, encoded_huffman_type] {
  const jsonStringLength = byteFormat[0];
  if (jsonStringLength === undefined) {
    throw new Error('undefined jsonStringLength');
  }
  const jsonStringBytes = byteFormat.slice(1, jsonStringLength + 1);
  const jsonString = bytesToString(jsonStringBytes);
  const parsed = FileSharing.safeParse(JSON.parse(jsonString));
  if (!parsed.success) {
    throw new Error('parsing json failed');
  }
  const fileSharing = parsed.data;
  const decodeInfoStart = jsonStringLength + 1;
  const decodeInfoEnd = jsonStringLength + 1 + fileSharing.decodeBitLength;
  const decodeInfo = byteFormat.slice(decodeInfoStart, decodeInfoEnd);
  const fileData = byteFormat.slice(decodeInfoEnd);
  const encoded_huffman_type: encoded_huffman_type = {
    data: fileData,
    decode_information: decodeInfo,
  };
  return [fileSharing, encoded_huffman_type];
}

/**
 * Client side function. Send a file compressed with Huffman coding to the server.
 */
export async function sendFile(channelId: ChannelId, filePath: string, ws: WebSocket) {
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
  const byteFormat = createByteFormat(channelId, fileName, result);
  sendData(byteFormat, 'FileSharing', ws);
}

/**
 * Server side function. Save a shared file and it's metadata to disk.
 */
export function handleFileUpload(bytes: Uint8Array, chatServer: ChatServer, ws: IWebSocket, sendMessage: boolean = true) {
  const userId = chatServer.getUserByWs(ws);
  const db = chatServer.db;
  if (userId === undefined) {
    console.log('Could not find user');
    return;
  }

  // save binary file to server
  const fileId = generateRandomFileId(userId);
  const [fileSharing, _] = parseByteFormat(bytes);
  fileSharing.from = userId;
  const res = db.addFile(fileId, fileSharing.to, bytes);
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
  db.saveUsersAndChannels();
  console.log('file saved with id: ' + fileId);
  if (sendMessage) handleMessage(message, db, chatServer);
}

/**
 * Client side function. Request a file from the server.
 */
export function requestFile(fileID: string, ws: WebSocket) {
  const requestFile: RequestFile = {
    fileID,
  };
  sendData(JSON.stringify(requestFile), 'RequestFile', ws);
}

/**
 * Server side function. Send a shared file to a client.
 */
export function handleFileRequest(requestFile: RequestFile, chatServer: ChatServer, ws: IWebSocket) {
  const fileId = requestFile.fileID;
  const db = chatServer.db;
  const data = db.getFile(fileId);
  if (data === undefined) return;
  sendData(data, 'FileSharing', ws);
}

/**
 * Client side function. Decode a shared file using it's metadata and save decoded file to disk.
 * @param fileSharing
 */
export function handleFileDownload(bytes: Uint8Array, relPath: string = 'downloads') {
  const [fileSharing, encoded_huffman_type] = parseByteFormat(bytes);
  const textFileStream = decode_huffman(encoded_huffman_type);

  // save file to client
  const projectLocation = getProjectDirectory();
  const downloadDirectory = path.join(projectLocation, relPath);

  const filePath = path.join(downloadDirectory, fileSharing.fileName);

  writeFileSync(filePath, textFileStream);
}
