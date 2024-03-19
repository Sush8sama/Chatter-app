// @author Kobe Raspoet
// @date 2024-02-27

import { expect, describe, it } from 'vitest';
import { decode_huffman, encode_huffman, frequencyTable, huffman_tree, serialize_tree } from './huffman-code.mjs';
import { readFileSync } from 'fs';
import { BitWriter } from './huffman-classes/bitWriter.mjs';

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
  it('can encode a Readable', () => {
    const result = encode_huffman(Buffer.from('aaabbcd'));
    expect(result).toEqual({
      data: new Uint8Array([234, 64, 5]),
      decode_information: new Uint8Array([22, 75, 29, 138, 194, 7]),
    });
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

  it('can serialize the tree', () => {
    const table = frequencyTable('abcdef');
    const tree = huffman_tree(table);
    const storage = new BitWriter();
    serialize_tree(tree, storage);
    expect(storage.data).toEqual(new Uint8Array([22, 75, 26, 197, 97, 89, 172]));
  });
});
