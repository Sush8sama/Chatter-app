import type { RawData, WebSocket } from 'ws';
import { FileSharing, Test, typeList } from './protocol-types.mjs';
import type { AnyZodObject, ZodObject } from 'zod';
import { File } from 'buffer';

/**
 * Send data to the server or client.
 * Takes ZodObject and WebSocket as input.
 * @returns
 */
// export function sendData(objectString: string, command: string, ws: WebSocket): Promise<Error | void> {
export function sendData(objectString: string, command: string): Promise<Error | void> {
  return new Promise((resolve, reject) => {
    const typeNumber = typeList.indexOf(command);
    const char = String.fromCharCode(typeNumber);
    console.log(typeNumber);
    console.log(char);

    if (typeof char === 'undefined') {
      reject(new Error('Error: command not found'));
    } else {
      const data = char + objectString;
      console.log(data);
      //   ws.send(data, (error) => {
      //     if (error) {
      //       reject(error);
      //     } else {
      //       resolve();
      //     }
      //   });
    }
  });
}

function identifyType(data: RawData) {
  let bytes = data as Uint8Array;
  const firstByte = bytes[0];
  console.log(bytes);
  console.log(firstByte);
  if (firstByte !== undefined) {
    const type = typeList[firstByte];
    bytes = bytes.slice(1);
    console.log(type);

    switch (type) {
      case 'FileSharing': {
        const parsed = FileSharing.safeParse(data);
        if (parsed.success) {
          console.log(parsed);
          // call function
        }
      }
      // call function
    }
  } else {
    console.log('undefined firstbyte');
  }
}

export function parseClientMessage(data: RawData) {
  const parsed = FileSharing.safeParse(data);
  if (parsed.success) {
    // call function
  }
}

const test: Test = {
  data: 'data',
};

const file: FileSharing = {
  from: 'adad',
  to: 'adad',
  fileName: 'adad',
  fileData: 'adad',
  decodeData: 'adad',
};

const objectString = JSON.stringify(test);

identifyType(Buffer.from(String.fromCharCode(1) + '{"data":"data"}'));
// console.log(String.fromCharCode(0) + 'this is ');

await sendData(objectString, 'Test');
