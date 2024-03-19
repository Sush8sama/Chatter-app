import { expect, describe, it } from 'vitest';
import { encode_huffman as encode_huffman_v1 } from '../huffman-code.mjs';
import { encode_huffman as encode_huffman_v2 } from '../huffman-code-v2.mjs';
import { encode } from '../lempel-ziv-welch.mjs';
import { Readable } from 'stream';
import { readFileSync, readdirSync, writeFileSync } from 'fs';
import { main } from './asciiConvert.mjs';

//files from https://www.gutenberg.org/

// array = [name, size, huffman1, huffman2, decode1/decode2, decode2, lzw]
// [
//   ['test7.txt', 26905, 1.6600851483926697, 1.6652225041777557, 1.78125, 64, 2.1556766284752826],
//   ['test1.txt', 169570, 1.6285546901261008, 1.6291022980554914, 1.4375, 80, 2.5101400361192527],
//   ['test4.txt', 215083, 1.6424191516169677, 1.6428707826976985, 1.45, 80, 2.5883365223774626],
//   ['test5.txt', 303710, 1.7176515832753638, 1.7179916507336719, 1.4375, 80, 2.7065250325271357],
//   ['test9.txt', 366713, 1.7485421385147217, 1.7488423331695988, 1.45, 80, 2.6905829267397925],
//   ['test2.txt', 607673, 1.7198698082501946, 1.7200547996388205, 1.475, 80, 2.835036203485985],
//   ['test10.txt', 645681, 1.7249531147313246, 1.7251144187686858, 1.4375, 80, 2.764364888064973],
//   ['test6.txt', 890419, 1.7419063921357656, 1.7420324843779957, 1.451219512195122, 82, 2.854794599603082],
//   ['test3.txt', 1161373, 1.6890536193185455, 1.6892034785542969, 1.7625, 80, 2.7777862819994596],
//   ['test8.txt', 5638544, 1.6296238065125483, 1.6296440591505454, 1.5375, 80, 2.9892814011262536],
// ];

const results = new Array<[string, number, number, number, number, number, number]>();
const raw_results = new Array<[string, number, number, number, number, number, number]>();

describe('huffman encoding v1', () => {
  it('calculates the compression ratio', () => {
    // let avg = 0;
    // for (const entry of arr) {
    //   avg += Number(entry[1]);
    // }
    // console.log(avg / arr.length);
    //main();
    // const dir = __dirname;
    // const files = readdirSync(dir);
    // for (const file_path of files) {
    //   if (file_path.endsWith('.txt')) {
    //     console.log(file_path);
    //     const file = readFileSync(dir + '/' + file_path);
    //     const encoded_v1 = encode_huffman_v1(file);
    //     const encoded_v2 = encode_huffman_v2(file);
    //     const encoded_LZW = encode(file);
    //     raw_results.push([
    //       file_path,
    //       file.length,
    //       encoded_v1.data.length,
    //       encoded_v1.decode_information.length,
    //       encoded_v2.data.length,
    //       encoded_v2.decode_information.length,
    //       encoded_LZW.length,
    //     ]);
    //     results.push([
    //       file_path,
    //       file.length,
    //       file.length / (encoded_v1.data.length + encoded_v1.decode_information.length),
    //       file.length / (encoded_v2.data.length + encoded_v2.decode_information.length),
    //       file.length / encoded_LZW.length,
    //       encoded_v1.decode_information.length / encoded_v2.decode_information.length,
    //       encoded_v2.decode_information.length,
    //     ]);
    //   }
    // }
    // raw_results.sort((a, b) => a[1] - b[1]);
    // results.sort((a, b) => a[1] - b[1]);
    // console.log(results);
    //writeFileSync('./results_compression.JSON', JSON.stringify({ result: results, raw: raw_results }));
  });
});
