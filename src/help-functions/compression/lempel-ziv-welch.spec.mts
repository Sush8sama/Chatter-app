// @author Kobe Raspoet
// @date 2024-02-19

import { expect, describe, it } from 'vitest';
import { decode, encode } from './lempel-ziv-welch.mjs';
import { Readable } from 'stream';
import { readFileSync } from 'fs';

describe('lzw encoding', () => {
  it('can encode a simple ASCII string correctly', async () => {
    const text = 'aaa';
    const result1 = await encode(Readable.from(text));
    // code is ascci(a) = 97 in 8 bits, 256 for 'aa' in 9 bits, so 1 bit used in last data byte
    expect(result1).toEqual(new Uint8Array([97, 128, 0, 1]));
  });
  it('can encode + decode using lzw', async () => {
    const text = 'to be or not to be that is the question!';
    const result1 = await encode(Readable.from(text));
    expect(decode(result1)).toEqual(text);
  });
  it('can encode + decode using lzw, single char', async () => {
    const text = 'aaaaaaaaaaaaaaaaaaaaaaaaaaa';
    const result1 = await encode(Readable.from(text));
    expect(decode(result1)).toEqual(text);
  });
  it('can encode + decode using lzw, file', async () => {
    const text = readFileSync('./README.md');
    const result1 = await encode(Readable.from(text));
    expect(decode(result1)).toEqual(text.toString());
  });
});
