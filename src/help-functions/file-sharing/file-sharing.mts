// @author Wouter Lambrecht
// @date 2023-11-20

import { createReadStream, createWriteStream, writeFile } from 'node:fs';
import type { WebSocket } from 'ws';
import path from 'path';
import type { ChannelId, UserId } from '../../protocol/proto.mjs';
import { decode_huffman, encode_huffman } from '../huffman-coding/huffman-code.mjs';
import type { FileSharing, RequestFile } from '../type-parsing/protocol-types.mjs';
import { sendData } from '../type-parsing/data-parser.mjs';

function bytesToString(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('utf8');
}

function stringToBytes(str: string): Uint8Array {
  return Uint8Array.from(Buffer.from(str));
}
function getDownloadsDirectory(): string {
  const projectName = 'team-07';
  const projectLocation = path.resolve('.').split(projectName)[0];
  if (projectLocation === undefined) throw new Error('Project location not found'); 
  return path.join(projectLocation, projectName, 'dowloads');
}

/**
 * Client side function. Send a file compressed with Huffman coding to the server.
 * @param userId
 * @param channelId
 * @param filePath
 * @param ws
 */
export async function sendFile(
  userId: UserId,
  channelId: ChannelId,
  filePath: string,
  ws: WebSocket,
) {
  const textFileStream = createReadStream(filePath);
  textFileStream.on('error', () => {
    console.log('Could not open file');
    return;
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
  sendData(JSON.stringify(fileSharing), 'FileSharing', ws);
}

/**
 * Server side function. Save a shared file and it's metadata to disk.
 * @param fileSharing
 * @returns Error if the file could not be saved, void otherwise.
 */
export async function handleFileUpload(fileSharing: FileSharing): Promise<Error | void> {
  const userId = fileSharing.from;
  const channelId = fileSharing.to;
  // save JSON file to server
  // send message to all clients in channel
  return Promise.resolve();
}

/**
 * Client side function. Request a file from the server.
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
) {
  const requestFile: RequestFile = {
    from: userId,
    to: channelId,
    fileID,
  };
  sendData(JSON.stringify(requestFile), 'RequestFile', ws);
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
  const downloadDirectory = getDownloadsDirectory();
  const filePath = path.join(downloadDirectory, fileSharing.fileName);
  writeFile(filePath, textFileStream, (err) => {console.log("File could not be downloaded: " + err);});
}
