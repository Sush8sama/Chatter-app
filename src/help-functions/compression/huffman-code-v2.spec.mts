// @author Kobe Raspoet
// @date 2024-02-27

import { expect, describe, it } from 'vitest';
import { decode_huffman, encode_huffman, frequencyTable } from './huffman-code-v2.mjs';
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
  it('can encode + decode a text', () => {
    const result = encode_huffman(Buffer.from('aaabbcd'));
    expect(decode_huffman(result).toString()).toEqual('aaabbcd');
  });
  it('can encode and decode a single char', () => {
    // const text = 'aaaaaaaa';
    const text = Array(5).join('a');
    const encoded = encode_huffman(Buffer.from(text));
    const decoded = decode_huffman(encoded);
    expect(decoded.toString()).toEqual(text);
  });

  it('works for a .txt file', () => {
    const file_path = './src/help-functions/compression/huffman-test.txt';
    const file = readFileSync(file_path);
    const encoded = encode_huffman(Buffer.from(file));
    const decoded = decode_huffman(encoded);
    expect(decoded).toEqual(file);
  });
});
