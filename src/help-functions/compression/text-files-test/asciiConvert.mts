import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

export function main() {
  const dir = __dirname;
  const files = readdirSync(dir);
  for (const file of files) {
    if (file.endsWith('txt')) {
      const text = readFileSync(dir + '/' + file);
      let result: string = '';
      for (const byte of text) {
        const c = String.fromCharCode(byte);
        if (c.charCodeAt(0) <= 127 && c.charCodeAt(0) >= 0) {
          result = result + c;
        } else {
          console.log('PROBLEEM!', c, c.charCodeAt(0));
        }
      }
      writeToFile(dir + '/' + file, result);
    }
  }
}

function writeToFile(filename: string, content: string) {
  writeFileSync(filename, content, 'binary');
}
