// @author Kobe Raspoet
// @date 2024-02-17

import { describe, bench } from 'vitest';
import { encode_huffman as encode_huffman_v1 } from '../huffman-code.mjs';
import { encode_huffman as encode_huffman_v2 } from '../huffman-code-v2.mjs';
import { encode } from '../lempel-ziv-welch.mjs';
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
describe.each([{ d: './src/help-functions/compression/text-files-test/test1.txt' }])('encode_huffman', ({ d }) => {
  bench(`huffman v1`, async () => {
    await encode_huffman_v1(Readable.from(readFileSync(d)));
  });
  bench(`huffman v2`, async () => {
    await encode_huffman_v2(Readable.from(readFileSync(d)));
  });
  bench(`LZW`, async () => {
    await encode(Readable.from(readFileSync(d)));
  });
});
