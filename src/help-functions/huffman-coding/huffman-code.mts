// @author Kobe Raspoet
// @date 30-10-2023
//all methods based on: https://aquarchitect.github.io/swift-algorithm-club/Huffman%20Coding/

import type { Readable } from 'stream';
import { BitWriter } from './huffman-classes/bitWriter.mjs';
import { Node } from './huffman-classes/Node.mjs';
import { date } from 'zod';

export function frequencyTable(text: string) {
  const frequencies = new Map<string, number>();
  for (const char of text) {
    const count = frequencies.get(String(char));
    frequencies.set(String(char), count ? count + 1 : 1);
  }
  const result = Array.from(frequencies).sort((a, b) => a[1] - b[1]);
  return result;
}

export function huffman_tree(frequencies: [string, number][]) {
  const results = new Array<Node>();
  for (const [char, count] of frequencies) {
    results.push(new Node(char, count));
  }
  while (results.length > 1) {
    results.sort((a, b) => a.count - b.count);

    const left = results.shift()!;
    const right = results.shift()!;
    const parentNode = new Node('', left.count + right.count);
    parentNode.addLeft(left);
    parentNode.addRight(right);
    left.addParent(parentNode);
    right.addParent(parentNode);
    results.push(parentNode);
  }
  return results[0];
}

const getCodes = (tree: Node | null, cb: (char: string, code: string) => void, code = ''): void => {
  if (!tree) {
    return;
  }

  if (!tree.left && !tree.right) {
    cb(tree.letter, code);
    return;
  }

  getCodes(tree.left!, cb, code + '0');
  getCodes(tree.right!, cb, code + '1');
};

type CallbackType = (error: Error | null, data: string | null) => void;

function readableToString(readable: Readable, callback: CallbackType): void {
  let data: string = '';
  readable.setEncoding('utf8');

  readable.on('data', (chunk: string) => {
    data += chunk;
  });

  readable.on('end', () => {
    callback(null, data);
  });

  readable.on('error', (err: Error) => {
    callback(err, null);
  });
}

export function encode_huffman(
  text: Readable,
): Promise<{ data: Uint8Array; remainingBits: number; freqs: [string, number][] }> {
  return new Promise((resolve, reject) => {
    readableToString(text, (err, data) => {
      if (err) {
        console.error('Error:', err);
        reject(err);
      } else {
        const charFrequencies = frequencyTable(String(data));
        const tree: Node = huffman_tree(charFrequencies)!;
        const result = new BitWriter();
        const codes: Map<string, string> = new Map(); // Map with symbols and codes
        getCodes(tree, (char, code) => {
          codes.set(char, code);
        });
        for (const char of String(data)) {
          const bits = String(codes.get(String(char)));
          for (const bit of bits) {
            result.writeBit(bit === '1');
          }
        }
        // Keeping track of the number of valid bits in the last byte
        const remainingBits = result.getRemainingBitCount();
        result.flush();
        resolve({ data: result.getData(), remainingBits: remainingBits, freqs: charFrequencies });
      }
    });
  });
}
function toBits(num: number): number[] {
  if (num < 0 || num > 255) {
    throw new Error('Number is out of range for 8 bits');
  }
  const result: number[] = [];
  for (let i = 7; i >= 0; i--) {
    const bit = (num >> i) & 1;
    result.push(bit);
  }
  return result;
}

export function decode_huffman(compressed: { data: Uint8Array; remainingBits: number; freqs: [string, number][] }) {
  const restored_tree = huffman_tree(compressed.freqs);
  let bits: number[] = [];
  for (let i = 0; i < compressed.data.length; i++) {
    if (i === compressed.data.length - 1) {
      bits = bits.concat(toBits(Number(compressed.data[i])));
      bits = bits.slice(0, bits.length - (8 - compressed.remainingBits));
    } else {
      bits = bits.concat(toBits(Number(compressed.data[i])));
    }
  }
  console.log('bits', bits);
  console.log(restored_tree);
  let result = '';
  let current_node = restored_tree;
  for (const bit of bits) {
    if (bit === 0) {
      current_node = current_node?.left;
    } else {
      current_node = current_node?.right;
    }
    if (current_node?.letter !== '') {
      result += current_node?.letter;
      current_node = restored_tree;
    }
  }
  return result;
}
