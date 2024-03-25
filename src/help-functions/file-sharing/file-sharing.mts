// @author Wouter Lambrecht
// @date 2023-11-28
// @author Kobe Raspoet (adjusted code to use LZW instead of Huffman compression)
// @date 2024-03-18

// File sharing flow:
// 1. Client sends a file to the server
// 2. Server saves the file and sends a message to all clients in the channel
// 3. Client requests the file from the server
// 4. Server sends the file to the client
// 5. Client decodes the file and saves it to disk

import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import type { WebSocket } from 'ws';
import path from 'path';
import type { ChannelId } from '../../protocol/proto.mjs';
import { MessageInfo, FileSharing, type RequestFile } from '../type-parsing/protocol-types.mjs';
import { sendData } from '../type-parsing/data-parser.mjs';
import type { IWebSocket } from '../../protocol/ws-interface.mjs';
import type { ChatServer } from '../../chat-server/chat-server.mjs';
import { generateRandomFileId, getProjectDirectory } from '../../database/db-helper.mjs';
import { handleSendMessage } from '../../chat-message/messages.mjs';
import { displaySendError } from '../../chat-client-ui/ui-files.mjs';
import { decode, encode, type encoded_lzw_type } from '../compression/lempel-ziv-welch.mjs';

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
 * Convert a 16 bit number to a 8 bit byte list.
 */
export function encodeAs2Bytes(n: number): Uint8Array {
  const buffer = Buffer.alloc(2);
  buffer.writeUInt16BE(n);
  return buffer;
}

/**
 * Convert a 8 bit byte list to a 16 bit number.
 */
export function decodeAs2Bytes(bytes: Uint8Array) {
  const buffer = Buffer.from(bytes);
  return buffer.readUInt16BE();
}

/**
 * Generate a byte list containing the file metadata and the file encoded data.
 * Byte format:
 * 0-1: json string length
 * 2-x: json string
 * x-end: file data
 */
export function createByteFormat(channelId: string, fileName: string, encoded_lzw: Uint8Array): Buffer {
  //const decodeInfoLength = encoded_huffman_type.decode_information.length;
  const fileSharing: FileSharing = {
    from: '',
    to: channelId,
    fileName: fileName,
  };
  const jsonString = JSON.stringify(fileSharing);
  const jsonStringBytes = stringToBytes(jsonString);
  const jsonStringLength = jsonStringBytes.length;
  const result = Buffer.concat([
    // new Uint8Array([jsonStringLength]),
    encodeAs2Bytes(jsonStringLength),
    jsonStringBytes,
    encoded_lzw,
  ]);
  return result;
}

/**
 * Extract the file metadata string from a byte list.
 */
export function parseFileSharingStringFromByteFormat(byteFormat: Uint8Array): string {
  if (byteFormat.length < 2) {
    throw new Error('wrong format');
  }
  const jsonStringLength = decodeAs2Bytes(byteFormat.slice(0, 2));
  const jsonStringBytes = byteFormat.slice(2, jsonStringLength + 2);
  const jsonString = bytesToString(jsonStringBytes);
  return jsonString;
}

/**
 * Extract the file metadata from a byte list.
 */
export function parseFileSharingObjectFromByteFormat(byteFormat: Uint8Array): FileSharing {
  const jsonString = parseFileSharingStringFromByteFormat(byteFormat);
  const parsed = FileSharing.safeParse(JSON.parse(jsonString));
  if (!parsed.success) {
    throw new Error('parsing json failed');
  }
  return parsed.data;
}

/**
 * Extract the file metadata, the file decode information and the file encoded data from a byte list.
 */
export function parseByteFormat(byteFormat: Uint8Array): [FileSharing, encoded_lzw_type] {
  const fileSharing = parseFileSharingObjectFromByteFormat(byteFormat);
  const jsonStringLength = decodeAs2Bytes(byteFormat.slice(0, 2));
  return [fileSharing, byteFormat.slice(2 + jsonStringLength)];
}

/**
 * Client side function. Send a file compressed with Lempel-Ziv_Welch coding to the server.
 */
export function sendFile(channelId: ChannelId, filePath: string, ws: WebSocket): boolean {
  // check if file exists
  const exists = existsSync(filePath);
  if (!exists) {
    void displaySendError(channelId, ws);
    return false;
  }
  const isDirectory = statSync(filePath).isDirectory();
  if (isDirectory) {
    void displaySendError(channelId, 'Cannot send a directory, filepath should be a file', ws);
    return;
  }
  const fileName = path.basename(filePath);
  const fileBuffer = readFileSync(filePath);
  let result;
  try {
    result = encode(fileBuffer);
  } catch (error) {
    return false;
  }
  const byteFormat = createByteFormat(channelId, fileName, result);
  sendData(byteFormat, 'FileSharing', ws);
  return true;
}

/**
 * Server side function. Save a shared file and it's metadata to disk.
 */
export async function handleFileUpload(
  bytes: Uint8Array,
  chatServer: ChatServer,
  ws: IWebSocket,
  sendMessage: boolean = true,
) {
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
  const res = await db.addFile(fileId, fileSharing.to, bytes);
  if (!res) {
    console.log('Could not save file');
    return;
  }

  // send message to all clients in channel
  const message: MessageInfo = MessageInfo.parse({
    M_id: 'message - ' + new Date(Date.now()).toUTCString() + new Date(Date.now()).getMilliseconds(),
    time: new Date(Date.now()).toUTCString(),
    sender: userId,
    msg: `shared ${fileSharing.fileName} with fileID ${fileId}`,
    channel: fileSharing.to,
    to: '',
    action: 'file',
  });
  await db.saveUsersAndChannels();
  console.log('file saved with id: ' + fileId);
  if (sendMessage) await handleSendMessage(message, 'files', db, chatServer);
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
export async function handleFileRequest(requestFile: RequestFile, chatServer: ChatServer, ws: IWebSocket) {
  const fileId = requestFile.fileID;
  const db = chatServer.db;
  const data = await db.getFile(fileId);
  if (data === undefined) return;
  sendData(data, 'FileSharing', ws);
}

function addVersionNumber(filePath: string, version: number): string {
  const extensionIndex = filePath.lastIndexOf('.');
  const filePathWithoutExtension = filePath.slice(0, extensionIndex);
  const fileExtension = filePath.slice(extensionIndex);
  return filePathWithoutExtension + ` (${version})` + fileExtension;
}

/**
 * Client side function. Decode a shared file using it's metadata and save decoded file to disk.
 * @param fileSharing
 */
export function handleFileDownload(bytes: Uint8Array, relPath: string = 'downloads') {
  const [fileSharing, encoded_lzw] = parseByteFormat(bytes);
  const textFileStream = decode(encoded_lzw);

  // save file to client
  const projectLocation = getProjectDirectory();
  const downloadDirectory = path.join(projectLocation, relPath);

  let filePath = path.join(downloadDirectory, fileSharing.fileName);

  // add version number if file already exists
  if (existsSync(filePath)) {
    let version = 1;
    while (existsSync(addVersionNumber(filePath, version))) {
      version++;
    }
    filePath = addVersionNumber(filePath, version);
  }

  writeFileSync(filePath, textFileStream);
}
