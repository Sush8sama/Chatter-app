// @author Wouter Lambrecht
// @date 2023-10-30

import { createReadStream } from 'node:fs';
import type { WebSocket } from 'ws';
import path from 'path';
import type { ChannelId, RequestFile, UserId } from '../protocol/proto.mjs';
import { decode_huffman, encode_huffman } from './huffman-coding/huffman-code.mjs';
import type { FileSharing } from './type-parsing/protocol-types.mjs';

function bytesToString(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('utf8');
}

function stringToBytes(str: string): Uint8Array {
  return Uint8Array.from(Buffer.from(str));
}

function sendData(data: string, ws: WebSocket): Promise<Error | void> {
  return new Promise((resolve, reject) => {
    ws.send(data, (error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

/**
 * Send a file compressed with Huffman coding to the server.
 * @param userId
 * @param channelId
 * @param filePath
 * @param ws
 * @returns Error if the file could not be opened or send, void otherwise.
 */
export async function sendFile(
  userId: UserId,
  channelId: ChannelId,
  filePath: string,
  ws: WebSocket,
): Promise<Error | void> {
  const textFileStream = createReadStream(filePath);
  textFileStream.on('error', () => {
    return Error('Could not open file');
  });
  const fileName = path.basename(filePath);

  const result = await encode_huffman(textFileStream);

  const fileSharing: FileSharing = {
    from: userId,
    to: channelId,
    fileName,
    fileData: bytesToString(result.data),
    decodeData: bytesToString(result.decode_information),
  };
  return sendData(JSON.stringify(fileSharing), ws);
}

/**
 * Server side function. Save a shared file and it's metadata to disk.
 * @param fileSharing
 * @returns Error if the file could not be saved, void otherwise.
 */
export async function receiveFile(fileSharing: FileSharing): Promise<Error | void> {
  const encodedFileData = fileSharing.fileData;
  const decodeData = fileSharing.decodeData;
  // save file metadata
  // save file content
  return Promise.resolve();
}

/**
 * Request a file from the server.
 * @param userId
 * @param channelId
 * @param fileID
 * @param ws
 * @returns Error if the file could not be requested, void otherwise.
 */
export function requestFile(
  userId: UserId,
  channelId: ChannelId,
  fileID: string,
  ws: WebSocket,
): Promise<Error | void> {
  const requestFile: RequestFile = {
    from: userId,
    to: channelId,
    fileID,
  };
  return sendData(JSON.stringify(requestFile), ws);
}

// client side
export function handleFileDownload(fileSharing: FileSharing) {
  const binaryFileData = fileSharing.fileData;
  const binaryTree = fileSharing.decodeData;
  const encoded_huffman_type = {
    data: stringToBytes(binaryFileData),
    decode_information: stringToBytes(binaryTree),
  };
  const textFileStream = decode_huffman(encoded_huffman_type);

  // save file to client
  textFileStream;
}
