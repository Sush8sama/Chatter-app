// @author Kobe Raspoet
// @date 2024-02-19

import { expect, describe, it } from 'vitest';
import { convert_to_binary, convert_to_bytes, decode, encode } from './lempel-ziv-welch.mjs';
import { Readable } from 'stream';

describe('lzw encoding', () => {
  it('can encode using lzw', async () => {
    const result1 = await encode(Readable.from('tobeornottobethatisthequestion'));
    const result2 = decode(result1);
    console.log('done');
    console.log(result1);
    console.log(result2);
  });
});
