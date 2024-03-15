// @author Kobe Raspoet
// @date 2024-02-17

import { describe, bench } from 'vitest';
import { encode_huffman as encode_huffman_v1 } from '../huffman-code.mjs';
import { encode_huffman as encode_huffman_v2 } from '../huffman-code-v2.mjs';
import { encode } from '../lempel-ziv-welch.mjs';
import { existsSync, readFileSync } from 'fs';
import { Readable } from 'stream';
//[7, 1, 4, 5, 9, 2, 10, 6, 3, 8]
// --reporter=json --outputFile=./test-output.json
let i = 10;
while (i > 1) {
  if (existsSync('./bench_results_compression/bench_compress_LZW_' + String(i - 1) + '.json')) {
    break;
  }
  i--;
}
describe.each([i])('encoding', (d) => {
  const path = './src/help-functions/compression/text-files-test/test' + String(d) + '.txt';
  bench(
    `huffman v1 ` + d,
    async () => {
      await encode(Readable.from(readFileSync(path)));
    },
    { warmupIterations: 1, iterations: 3 },
  );
  // bench(
  //   `huffman v2 ` + d,
  //   async () => {
  //     await encode_huffman_v2(Readable.from(readFileSync(path)));
  //   },
  //   { time: 200000, warmupIterations: 1 },
  // );
  // bench(
  //   `LZW ` + d,
  //   async () => {
  //     await encode(Readable.from(readFileSync(path)));
  //   },
  //   { time: 200000, warmupIterations: 1 },
  // );
});
