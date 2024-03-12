import { expect, describe, it } from 'vitest';
import { encode_huffman as encode_huffman_v1 } from '../huffman-code.mjs';
import { encode_huffman as encode_huffman_v2 } from '../huffman-code-v2.mjs';
import { encode } from '../lempel-ziv-welch.mjs';
import { Readable } from 'stream';
import { readFileSync, readdirSync } from 'fs';
import { main } from './asciiConvert.mjs';

//results with entries: [filesize (number of letters/symbols), compression]
//files from https://www.gutenberg.org/
//results in [bytes, compression]:[
//   [ 3521, 1.5839974293059127, 1.8102827763496143 ],
//   [ 25664, 1.4944762411819512, 1.7079728470650872 ],
//   [ 156134, 1.4705048167482913, 1.6805769334266185 ],
//   [ 196241, 1.5727463614797716, 1.7974244131197392 ],
//   [ 202854, 1.4838549895919544, 1.6958342738193766 ],
//   [ 350006, 1.5833199776658773, 1.8095085459038598 ],
//   [ 569406, 1.5755860653534417, 1.800669788975362 ],
//   [ 617516, 1.546148981589053, 1.7670274075303463 ],
//   [ 849389, 1.5774763765488962, 1.8028301446273098 ],
//   [ 1091525, 1.5386743035093173, 1.7584849182963627 ],
//   [ 5182733, 1.471597607550077, 1.6818258372000878 ]
// ]

const results = new Array<[string, number, number, number, number, number]>();

describe('huffman encoding v1', () => {
  it('calculates the compression ratio', async () => {
    // const arr = [
    //   [3521, 1.5839974293059127, 1.8102827763496143],
    //   [25664, 1.4944762411819512, 1.7079728470650872],
    //   [156134, 1.4705048167482913, 1.6805769334266185],
    //   [196241, 1.5727463614797716, 1.7974244131197392],
    //   [202854, 1.4838549895919544, 1.6958342738193766],
    //   [350006, 1.5833199776658773, 1.8095085459038598],
    //   [569406, 1.5755860653534417, 1.800669788975362],
    //   [617516, 1.546148981589053, 1.7670274075303463],
    //   [849389, 1.5774763765488962, 1.8028301446273098],
    //   [1091525, 1.5386743035093173, 1.7584849182963627],
    //   [5182733, 1.471597607550077, 1.6818258372000878],
    // ];
    // let avg = 0;
    // for (const entry of arr) {
    //   avg += Number(entry[1]);
    // }
    // console.log(avg / arr.length);
    //main();
    const dir = __dirname;
    const files = readdirSync(dir);
    for (const file_path of files) {
      if (file_path.endsWith('test1.txt')) {
        const file = readFileSync(dir + '/' + file_path);
        const encoded_v1 = await encode_huffman_v1(Readable.from(file));
        const encoded_v2 = await encode_huffman_v2(Readable.from(file));
        const encoded_LZW = await encode(Readable.from(file));
        console.log(encoded_v1, encoded_v2);
        results.push([
          file_path,
          file.length,
          file.length / (encoded_v1.data.length + encoded_v1.decode_information.length),
          file.length / (encoded_v2.data.length + encoded_v2.decode_information.length),
          encoded_v1.decode_information.length / encoded_v2.decode_information.length,
          file.length / encoded_LZW.length,
        ]);
      }
    }
    results.sort((a, b) => a[1] - b[1]);
    console.log(results);
  });
});
