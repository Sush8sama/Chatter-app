import { Readable } from 'node:stream';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

export function main() {
  const dir = __dirname;
  const files = readdirSync(dir);

  for (const file of files) {
    if (file.endsWith('txt')) {
      const text = readFileSync(dir + '/' + file, 'ascii');
      readableToString(Readable.from(text), (err, data) => {
        if (err) {
          console.error('Error:', err);
          return;
        } else {
          let result: string = '';
          console.log('start', file);
          for (const c of String(data)) {
            if (c.charCodeAt(0) <= 255 && c.charCodeAt(0) >= 0) {
              result = result + c;
            } else {
              console.log('PROBLEEM!', c, c.charCodeAt(0));
            }
          }
          writeFileSync(dir + '/' + file, result, 'ascii');
        }
      });
    }
  }
}
type CallbackType = (error: Error | null, data: string | null) => void;

function readableToString(readable: Readable, callback: CallbackType): void {
  let data: string = '';
  readable.setEncoding('utf8');

  readable.on('data', (chunk: string) => {
    data += chunk;
  });

  readable.on('end', () => {
    callback(null, data);
  });

  readable.on('error', (err: Error) => {
    callback(err, null);
  });
}
