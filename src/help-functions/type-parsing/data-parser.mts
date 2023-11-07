import type { RawData, WebSocket } from 'ws';
import { FileSharing, Test, typeList } from './protocol-types.mjs';

/**
 * Send data to the server or client.
 * Takes ZodObject and WebSocket as input.
 * @returns
 */
// export function sendData(objectString: string, command: string, ws: WebSocket): Promise<Error | void> {
export function sendData(objectString: string, command: string, ws: WebSocket): Promise<Error | void> {
  return new Promise((resolve, reject) => {
    const typeNumber = typeList.indexOf(command);
    const bytes = Buffer.from(objectString);
    console.log('bytes ', bytes);
    const commandbyte = Buffer.from(String.fromCharCode(typeNumber));
    console.log('commandbyte ', commandbyte);
    console.log(typeNumber);
    const dataToSend = Buffer.concat([commandbyte, bytes]);
    console.log('dataToSend ', dataToSend);

    ws.send(dataToSend, (error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

function parseMessage(data: RawData) {
  const bytes = data as Buffer;
  const firstByte = bytes[0];
  if (firstByte !== undefined) {
    const type = typeList[firstByte];
    const endbytes = bytes.slice(1);
    const string = endbytes.toString();
    switch (type) {
      case 'Test': {
        const parsed = Test.safeParse(JSON.parse(string));
        if (parsed.success) {
          console.log('parsed type Test:', parsed);
          // call function
        }
        break;
      }
      case 'FileSharing': {
        const parsed = FileSharing.safeParse(JSON.parse(string));
        if (parsed.success) {
          console.log('parsed type FileSharing', parsed);
          // call function
        }
        break;
      }
    }
  } else {
    console.log('undefined firstbyte');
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

const typeNumber = typeList.indexOf('Test');
const objectString = JSON.stringify(test);

const testbytes = Buffer.from(objectString);
const testcommandbyte = Buffer.from(String.fromCharCode(typeNumber));
const testdataToSend = Buffer.concat([testcommandbyte, testbytes]);
// const parsed = Test.parse(JSON.parse(testbytes.toString()));
// console.log('testparse ', parsed);

parseMessage(testdataToSend);
parseMessage(
  Buffer.concat([Buffer.from(String.fromCharCode(typeList.indexOf('FileSharing'))), Buffer.from(JSON.stringify(file))]),
);
// console.log(String.fromCharCode(0) + 'this is ');

//await sendData(objectString, 'Test');
