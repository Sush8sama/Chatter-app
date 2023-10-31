// @author Kobe Raspoet
// @date 2023-10-31

import { expect, describe, it, vi } from 'vitest';
import './huffman-code.mjs';
import { decode_huffman, encode_huffman, frequencyTable } from './huffman-code.mjs';
import { Readable } from 'stream';
import { readFileSync } from 'fs';

describe('huffman encoding', () => {
  it('can find the correct frequency table', () => {
    const result = [
      ['c', 1],
      ['d', 1],
      ['b', 2],
      ['a', 3],
    ];
    expect(frequencyTable('aaabbcd')).toEqual(result);
  });
  it('can encode a Readable', async () => {
    const result = await encode_huffman(Readable.from('aaabbcd'));
    expect(result).toEqual({
      data: new Uint8Array([21, 184]),
      remainingBits: 5,
      freqs: [
        ['c', 1],
        ['d', 1],
        ['b', 2],
        ['a', 3],
      ],
    });
  });
  it('can decode', async () => {
    const text = 'aaaaaaaa';
    const encoded = await encode_huffman(Readable.from(text));
    console.log('compression: ', text.length / (encoded.data.length + encoded.freqs.length * 2));
    const decoded = decode_huffman(encoded);
    expect(decoded).toEqual(text);
  });

  it('works for a txt file', async () => {
    const file_path = './src/help-functions/huffman-coding/huffman-test.txt';
    const file = readFileSync(file_path);
    const encoded = await encode_huffman(Readable.from(file));
    console.log(encoded);
    console.log('compression: ', file.toString().length / (encoded.data.length + encoded.freqs.length * 2));
    const decoded = decode_huffman(encoded);
    expect(decoded).toEqual(file.toString());
  });
});
