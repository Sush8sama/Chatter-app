// @author Kobe Raspoet
// @date 2024-02-19

import { expect, describe, it } from 'vitest';
import { decode, encode } from './lempel-ziv-welch.mjs';
import { readFileSync } from 'fs';

describe('lzw encoding', () => {
  it('can encode a simple ASCII string correctly', () => {
    const text = 'aaa';
    const result1 = encode(Buffer.from(text));
    // code is ascci(a) = 97 in 7 bits, 256 for 'aa' in 8 bits, so 1 bit used in last data byte
    expect(result1).toEqual(new Uint8Array([195, 0, 7]));
  });
  it('can encode + decode using lzw', () => {
    const text = 'to be or not to be that is the question!\x00';
    const result1 = encode(Buffer.from(text));
    expect(decode(result1).toString()).toEqual(text);
    const text2 = '';
    const result2 = encode(Buffer.from(text2));
    expect(decode(result2).toString()).toEqual(text2);
  });
  it('can encode + decode using lzw, single char', () => {
    const text = 'aaaaaaaaaaaaaaaaaaaaaaaaaaa';
    const result1 = encode(Buffer.from(text));
    expect(decode(result1).toString()).toEqual(text);
  });
  it('can encode + decode using lzw, file', () => {
    const text = readFileSync('./README.md');
    const result1 = encode(text);
    expect(decode(result1)).toEqual(text);
  });
});
