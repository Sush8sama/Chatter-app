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

/**
 * Encodes the text using LZW encoding algorithm
 * @param text : Readable of text (ASCII) you want to compress
 * @returns a Promise of the compressed veresion of the data
 */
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
        //create initial dictionnary
        const dict = initialize_encoding_dict();
        //current code length
        let nBits = 8;
        let next = 256; // next code
        const encoded: number[] = []; // result
        let current_sequence = '';
        let next_sequence = '';
        // boolean to indicate increase of code length is required
        let size_increase_next_step = false;
        // loop over characters, apply LZW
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
            // check if code length would exceed the MAX_CODE_SIZE or not
            if (next >= 2 ** nBits && nBits < MAX_CODE_SIZE) {
              nBits += 1;
              // put a -1 next iteration to indicate this increase
              size_increase_next_step = true;
            }
            //only add new code to dict if it can be represented with max MAX_CODE_SIZE bits
            if (next < nBits ** MAX_CODE_SIZE) {
              dict.set(next_sequence, next++);
            }
            current_sequence = char;
          }
        }
        // check if there is still data left over, add it to result
        if (current_sequence !== '') {
          encoded.push(Number(dict.get(current_sequence)));
        }
        // return the compressed data in byte format (Uint8Array)
        resolve(convert_to_bytes(encoded));
      }
    });
  });
}

/**
 * converts number array to byte array
 * @param encoded : array with (positive) numbers with bit-length starting at 8 (number -1 indicates rest of the array has increased bit-length per number)
 * @returns a byte array containing the numbers
 */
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

/**
 * converts a number to a binary representation of a given length
 * @param code : the number
 * @param nBits : the length of the binary representation
 * @returns a string of the bit sequence
 */
export function convert_to_binary(code: number, nBits: number): string {
  let result = (code >>> 0).toString(2);
  if (result.length < nBits) {
    result = '0'.repeat(nBits - result.length) + result;
  }
  return result;
}

/**
 * decodes compressed data using LZW
 * @param encoded_data : the compressed data resulting from the encode function
 * @returns a string containing the original text
 */
export function decode(encoded_data: encoded_lzw_type): string {
  const result = [];
  // initialize starting dictionnary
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
  //index starts at second character, first is initialized before while loop
  let index = 8;
  // code size starts at 8, will increase following same rules as in encoding algorithm
  let code_size = 8;
  let next = 256;
  // the last sequence (before current char)
  let last = '';
  // add first char to result (first one is initialized before while loop)
  result.push(dict.get(bits_to_number(bits.slice(0, 8))));
  last = String(dict.get(bits_to_number(bits.slice(0, 8))));
  //iteration over entire bitstream
  while (index < bits.length) {
    // get the next character out of the stream
    const code = bits_to_number(bits.slice(index, index + code_size));
    // check dictionnary
    if (dict.has(code)) {
      // get the string linked to this code
      const word = String(dict.get(code));
      // add the string to the result
      result.push(word);
      // add new entry to the dictionnary
      dict.set(next++, last + word[0]);
      // update last sequence
      last = word;
    } else {
      // should not occur!
      console.log(code);
      console.error('code not found in dictionnary');
    }
    // jump to next character
    index += code_size;
    // check if code_size should be increased or not
    if (next > 2 ** code_size && code_size < MAX_CODE_SIZE) {
      code_size += 1;
    }
  }
  // join all decoded strings into one text
  return result.join('');
}

/**
 * converts a binary representation to a number
 * @param bits : number array with ones and zeros
 * @returns the number represented by the bits
 */
function bits_to_number(bits: number[]) {
  return parseInt(bits.join(''), 2);
}

/**
 * creates a Map object functioning as a dictionnary for the LZW compression algorithm (encoding version)
 * @returns Map<string, number> mapping all ASCII to a number (1 byte)
 */
function initialize_encoding_dict(): Map<string, number> {
  const dict: Map<string, number> = new Map();
  for (let i = 0; i < 256; i++) {
    dict.set(String.fromCharCode(i), i);
  }
  return dict;
}

/**
 * creates a Map object functioning as a dictionnary for the LZW compression algorithm (decoding version)
 * @returns Map<number, string> mapping all bytes to their ASCII values
 */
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
