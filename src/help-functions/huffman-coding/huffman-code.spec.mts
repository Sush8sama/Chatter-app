// @author Kobe Raspoet
// @date 30-10-2023

import { expect, describe, it, vi } from 'vitest';
import './huffman-code.mjs';
import { decode_huffman, encode_huffman, frequencyTable } from './huffman-code.mjs';
import { Readable } from 'stream';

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
    const text = 'ik ben kobe, wie ben jij?';
    const encoded = await encode_huffman(Readable.from(text));
    const decoded = decode_huffman(encoded);
    console.log(decoded);
    expect(decoded).toEqual(text);
  });
});
