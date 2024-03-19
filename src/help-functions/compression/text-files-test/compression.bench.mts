// @author Kobe Raspoet
// @date 2024-02-17

import { describe, bench } from 'vitest';
import { encode_huffman as encode_huffman_v1 } from '../huffman-code.mjs';
import { encode_huffman as encode_huffman_v2 } from '../huffman-code-v2.mjs';
import { encode } from '../lempel-ziv-welch.mjs';
import { existsSync, readFileSync } from 'fs';

//[7, 1, 4, 5, 9, 2, 10, 6, 3, 8]
// --reporter=json --outputFile=./test-output.json

// let i = 10;
// while (i > 1) {
//   if (existsSync('./bench_results_compression/bench_compress_' + String(i - 1) + '.json')) {
//     break;
//   }
//   i--;
// }

describe.each([7, 1, 4, 5, 9, 2, 10, 6, 3])('encoding', async (d) => {
  const path = './src/help-functions/compression/text-files-test/test' + String(d) + '.txt';
  const file = readFileSync(path);
  await new Promise((r) => setTimeout(r, 50));
  bench(`LZW ` + d, () => {
    encode(file);
  });
  await new Promise((r) => setTimeout(r, 10));
  bench(`huffman v2 ` + d, () => {
    encode_huffman_v2(file);
  });
  await new Promise((r) => setTimeout(r, 10));
  bench(`huffman v1 ` + d, () => {
    encode_huffman_v1(file);
  });
  await new Promise((r) => setTimeout(r, 10));
});
