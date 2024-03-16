// @author Kobe Raspoet
// @date 2024-03-12

import { describe, bench } from 'vitest';
import { encode_huffman as encode_huffman_v1, decode_huffman as decode_huffman_v1 } from '../huffman-code.mjs';
import { encode_huffman as encode_huffman_v2, decode_huffman as decode_huffman_v2 } from '../huffman-code-v2.mjs';
import { encode, decode } from '../lempel-ziv-welch.mjs';
import { readFileSync } from 'fs';
import { Readable } from 'stream';
import { existsSync } from 'fs';

//--reporter=json --outputFile=./test-output.json
let i = 10;
while (i > 1) {
  if (existsSync('./bench_results_decompression/bench_decompress_Huffmanv1_' + String(i - 1) + '.json')) {
    break;
  }
  i--;
}
//
const path = './src/help-functions/compression/text-files-test/test' + String(i) + '.txt';
const encoded_1 = await encode_huffman_v1(Readable.from(readFileSync(path)));
describe.each([i])('encoding', (d) => {
  //const encoded_2 = await encode_huffman_v2(Readable.from(readFileSync(path)));
  //const encoded_3 = await encode(Readable.from(readFileSync(path)));

  bench(
    `huffman v1 ` + d,
    () => {
      decode_huffman_v1(encoded_1);
    },
    { warmupIterations: 0, iterations: 1 },
  );
  // bench(`huffman v2 ` + d, () => {
  //   decode_huffman_v2(encoded_2);
  // });
  // bench(`LZW ` + d, () => {
  //   decode(encoded_3);
  // });
});
