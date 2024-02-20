//@author Kobe Raspoet
//@date 2024-02-17

import { Readable } from 'stream';
import { BitWriter, concatArray } from './huffman-classes/bitWriter.mjs';

//USEFULL TYPES:

//callbackType to receive data or error
type CallbackType = (error: Error | null, data: string | null) => void;
//object type of encoded message
export type encoded_lzw_type = Uint8Array;

//CONSTANTS
const MAX_CODE_SIZE = 12;

/**
 * this function works very closely with encode function
 * @param readable : Readable object that needs to be encoded
 * @param callback : callback function to store the data of the readable, also an error value
 */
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

export function encode(text: Readable): Promise<encoded_lzw_type> {
  return new Promise((resolve, reject) => {
    readableToString(text, (err, data) => {
      if (err) {
        console.error('Error:', err);
        reject(err);
      } else {
        if (data === null) {
          reject('data null');
        }
        const dict = initialize_encoding_dict();
        let nBits = 8;
        let next = 256; // next code
        const encoded: number[] = []; // result
        let current_sequence = '';
        let next_sequence = '';
        let size_increase_next_step = false;
        for (const char of String(data).split('')) {
          next_sequence = current_sequence + char;
          if (dict.has(next_sequence)) {
            current_sequence = next_sequence;
          } else {
            encoded.push(Number(dict.get(current_sequence))); // add encoding to result
            //check if code_size should increase
            if (size_increase_next_step) {
              size_increase_next_step = false;
              // -1 represents a code size increase
              encoded.push(-1);
            }
            if (next >= 2 ** nBits && nBits < MAX_CODE_SIZE) {
              nBits += 1;
              size_increase_next_step = true;
            }
            //only add new code to dict if it can be represented with max MAX_CODE_SIZE bits
            if (next < nBits ** MAX_CODE_SIZE) {
              dict.set(next_sequence, next++);
            } // add new substring to dict

            current_sequence = char;
          }
        }
        // check if there is still data left over
        if (current_sequence !== '') {
          encoded.push(Number(dict.get(current_sequence)));
        }

        resolve(convert_to_bytes(encoded));
      }
    });
  });
}

export function convert_to_bytes(encoded: number[]): Uint8Array {
  const writer = new BitWriter();
  let size = 8;
  for (const code of encoded) {
    if (code === -1) {
      size += 1;
    } else {
      const bits = convert_to_binary(code, size);
      for (const bit of bits) {
        writer.writeBit('1' === bit);
      }
    }
  }
  const remainingBits = writer.getRemainingBitCount();
  // Complete the final byte with 0 bits to have a whole number of bytes
  writer.flush();
  let result = writer.getData();
  result = concatArray(result, remainingBits);
  return result;
}

export function convert_to_binary(code: number, nBits: number): string {
  let result = (code >>> 0).toString(2);
  if (result.length < nBits) {
    result = '0'.repeat(nBits - result.length) + result;
  }
  return result;
}

export function decode(encoded_data: encoded_lzw_type) {
  const result = [];
  const dict = initialize_decoding_dict();
  let bits: number[] = [];
  //iterate over data to recombine all bytes to one long bit array
  for (let i = 0; i < encoded_data.length; i++) {
    //special case to exclude added 0 bits in last byte
    if (i === encoded_data.length - 1) {
      const nBits = Number(encoded_data[i]);
      bits = bits.slice(0, bits.length - (8 - nBits));
    } else {
      bits = bits.concat(ByteToBits(Number(encoded_data[i])));
    }
  }
  // start decode iteration
  let index = 8;
  let code_size = 8;
  let next = 256;
  let last = '';
  // add first char to result
  result.push(dict.get(bits_to_number(bits.slice(0, 8))));
  last = String(dict.get(bits_to_number(bits.slice(0, 8))));
  while (index < bits.length) {
    const code = bits_to_number(bits.slice(index, index + code_size));
    if (dict.has(code)) {
      const word = String(dict.get(code));
      result.push(word);
      dict.set(next++, last + word[0]);
      last = word;
    } else {
      console.log(code);
    }
    index += code_size;
    if (next > 2 ** code_size && code_size < MAX_CODE_SIZE) {
      code_size += 1;
    }
  }
  return result.join('');
}

function bits_to_number(bits: number[]) {
  return parseInt(bits.join(''), 2);
}

function initialize_encoding_dict() {
  const dict: Map<string, number> = new Map();
  for (let i = 0; i < 256; i++) {
    dict.set(String.fromCharCode(i), i);
  }
  return dict;
}

function initialize_decoding_dict() {
  const dict: Map<number, string> = new Map();
  for (let i = 0; i < 256; i++) {
    dict.set(i, String.fromCharCode(i));
  }
  return dict;
}

/**
 * converts numbers in range [0, 255] to binary representation, 8 bits
 * @param num : input number to convert to binary
 * @returns an Array<number> with each element a 1 or a 0
 * e.g. toBits(8) = [0,0,0,0,1,0,0,0]
 */
function ByteToBits(num: number): number[] {
  if (num < 0 || num > 255) {
    throw new Error('Number is out of range for 8 bits: ' + String(num));
  }
  const result: number[] = [];
  for (let i = 7; i >= 0; i--) {
    const bit = (num >> i) & 1;
    result.push(bit);
  }
  return result;
}
