// @author Kobe Raspoet
// @date 2024-02-17

import { describe, bench } from 'vitest';
import { encode_huffman, decode_huffman } from '../huffman-code.mjs';
import { readFileSync } from 'fs';
import { Readable } from 'stream';
// [
//     { d: './src/help-functions/huffman-coding/text-files-test/test1.txt' },
//     { d: './src/help-functions/huffman-coding/text-files-test/test2.txt' },
//     { d: './src/help-functions/huffman-coding/text-files-test/test3.txt' },
//     { d: './src/help-functions/huffman-coding/text-files-test/test4.txt' },
//     { d: './src/help-functions/huffman-coding/text-files-test/test5.txt' },
//     { d: './src/help-functions/huffman-coding/text-files-test/test6.txt' },
//     { d: './src/help-functions/huffman-coding/text-files-test/test7.txt' },
//     { d: './src/help-functions/huffman-coding/text-files-test/test8.txt' },
//     { d: './src/help-functions/huffman-coding/text-files-test/test9.txt' },
//     { d: './src/help-functions/huffman-coding/text-files-test/test10.txt' },
//     { d: './src/help-functions/huffman-coding/text-files-test/romeoXjulliet.txt' },
//   ]
describe.each([{ d: './src/help-functions/huffman-coding/text-files-test/test4.txt' }])('encode_huffman', ({ d }) => {
  bench(`huffman v1`, async () => {
    await encode_huffman(Readable.from(readFileSync(d)));
  });
});
