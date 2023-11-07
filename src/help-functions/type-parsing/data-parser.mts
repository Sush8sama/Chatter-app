import type { RawData, WebSocket } from 'ws';
import { FileSharing, Test, typeList } from './protocol-types.mjs';

/**
 * Send data to the server or client.
 * Takes string from zodobject as input (JSON.stringify), string (name of zod object/type) and WebSocket as input.
 */
// export function sendData(objectString: string, command: string, ws: WebSocket): Promise<Error | void> {
export function sendData(objectString: string, command: string, ws: WebSocket): Promise<Error | void> {
  return new Promise((resolve, reject) => {
    const typeNumber = typeList.indexOf(command);
    if (typeNumber === -1) reject(new Error('type not found'));
    const bytes = Buffer.from(objectString);
    const commandbyte = Buffer.from(String.fromCharCode(typeNumber));
    const dataToSend = Buffer.concat([commandbyte, bytes]);
    ws.send(dataToSend, (error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

/**
 * parses received data from server or client according to the correct zodobject.
 * Takes RawData as input.
 */
export function parseMessage(data: RawData) {
  const bytes = data as Uint8Array;
  const firstByte = bytes[0];
  if (firstByte !== undefined) {
    const type = typeList[firstByte];
    const endbytes = bytes.slice(1);
    const string = endbytes.toString();
    switch (type) {
      case 'Test': {
        const parsed = Test.parse(JSON.parse(string));
        console.log('parsed type Test:', parsed); //replace with function
        break;
      }
      case 'FileSharing': {
        const parsed = FileSharing.parse(JSON.parse(string));
        console.log('parsed type FileSharing:', parsed); //replace with function
        break;
      }
    }
  } else {
    console.log('undefined firstbyte');
  }
}

/**
 * Command line tests, to be replaced/complemented with unit tests
 */

// const test: Test = {
//   data: 'data',
// };
//
// const file: FileSharing = {
//   from: 'adad',
//   to: 'adad',
//   fileName: 'adad',
//   fileData: 'adad',
//   decodeData: 'adad',
// };
//
// const typeNumber = typeList.indexOf('Test');
// const objectString = JSON.stringify(test);
//
// const testbytes = Buffer.from(objectString);
// const testcommandbyte = Buffer.from(String.fromCharCode(typeNumber));
// const testdataToSend = Buffer.concat([testcommandbyte, testbytes]);
// // const parsed = Test.parse(JSON.parse(testbytes.toString()));
// // console.log('testparse ', parsed);
//
// parseMessage(testdataToSend);
// parseMessage(
//   Buffer.concat([Buffer.from(String.fromCharCode(typeList.indexOf('FileSharing'))), Buffer.from(JSON.stringify(file))]),
// );
// // console.log(String.fromCharCode(0) + 'this is ');
//
// // does not work without removing websocket from sendData
// // await sendData(objectString, 'Test');
