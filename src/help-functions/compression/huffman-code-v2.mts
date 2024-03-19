// @author Kobe Raspoet
// @date 2023-02-27
//all methods based on: https://aquarchitect.github.io/swift-algorithm-club/Huffman%20Coding/
// this version uses canonical huffman coding making the decode information more compact

import { BitWriter, concatArray } from './huffman-classes/bitWriter.mjs';

//USEFULL TYPES:

//object type of encoded message
export type encoded_huffman_type = {
  data: Uint8Array;
  decode_information: Uint8Array;
};

//constants
const ASCII_BITS = 7;

/**
 * determine the frequencies of characters in the string
 * @param text : string of characters of which we want the frequencies
 * @returns an array containing tuples of the form (char, frequency)
 */
export function frequencyTable(text: string): Array<[string, number]> {
  const frequencies = new Map<string, number>();
  for (const char of text) {
    if (char.charCodeAt(0) >= 2 ** ASCII_BITS) {
      console.error('non ascii character!');
    }
    const count = frequencies.get(String(char));
    frequencies.set(String(char), count ? count + 1 : 1);
  }
  const result = Array.from(frequencies).sort((a, b) => a[1] - b[1]);
  return result;
}

/**
 * finds the codesizes based on frequencies
 * @param frequencies: sorted array (from low to high frequency)
 * @returns a Map object mapping characters to their code size (number of bits)
 */
function getCodesSizes(frequencies: Array<[string, number]>): Map<string, number> {
  const tree = frequencies;
  const result: Map<string, number> = new Map();
  while (tree.length > 1) {
    const right = tree.shift()!;
    const left = tree.shift()!;
    const newNode: [string, number] = [String(left[0] + right[0]), Number(left[1] + right[1])];
    for (const char of newNode[0]) {
      if (result.has(char)) {
        result.set(char, result.get(char)! + 1);
      } else {
        result.set(char, 1);
      }
    }
    let index = 0;
    while (index < tree.length && tree[index]![1] < newNode[1]) {
      index++;
    }
    tree.splice(index, 0, newNode);
  }
  return result;
}

/**
 * create the canonical huffman codes
 * @param sizes : sorted array with code sizes and symbols
 * @returns Map<string (letter), string (code)> with all canonical codes, if inverted Map key and value are swapped
 */
export function create_canonical_codes(sizes: Array<[string, number]>, inverted = false): Map<string, string> {
  const result: Map<string, string> = new Map<string, string>();
  // first element all zeros
  if (sizes.length === 0) {
    console.log('no sizes!');
    return result;
  }
  const first = sizes[0]!;
  if (inverted) {
    result.set('0'.repeat(first[1]), first[0]);
  } else {
    result.set(first[0], '0'.repeat(first[1]));
  }
  let code: number = 0;
  for (let i = 1; i < sizes.length; i++) {
    const last = sizes[i - 1]!;
    const entry = sizes[i]!;
    //code for new char
    code = (code + 1) << (entry[1] - last[1]);
    let entry_code = code.toString(2);
    if (entry_code.length !== entry[1]) {
      entry_code = '0'.repeat(entry[1] - entry_code.length) + entry_code;
    }
    if (inverted) {
      result.set(entry_code, entry[0]);
    } else {
      result.set(entry[0], entry_code);
    }
  }
  return result;
}

/**
 * encodes buffer object using huffman codes
 * @param file : Buffer object we want to encode
 * @returns an object with fields:
 * data : Uint8array with the encoded bytes, last byte is number of usefull bits in the last byte of the data
 * decode_information : serialized version of the huffman tree, last byte is number of usefull bits in last byte of the serialized tree
 * OR rejects the promise when an error occurs
 */
export function encode_huffman(file: Buffer): encoded_huffman_type {
  const data = file.toString();
  //construct frequency table of the data
  const charFrequencies = frequencyTable(data);
  //SPECIAL CASE: only 1 character
  if (charFrequencies.length === 1) {
    //decode info
    const storage_special_case = new BitWriter();
    //indicate with eight 0 bits at start (at place where normally bit size would be in first three bits)
    for (let i = 0; i < 8; i++) {
      storage_special_case.writeBit(false);
    }
    //followed by 8 bits describing the letter,
    const letter_binary = LetterToBits(String(charFrequencies[0]).charCodeAt(0));
    for (const bit of letter_binary) {
      storage_special_case.writeBit(bit === 1);
    }
    storage_special_case.flush();
    // data info
    //next store the number of times the character occurs in the data
    const storage_special_case_data = new BitWriter();
    const length_binary = String(data).length.toString(2);
    for (const bit of length_binary) {
      storage_special_case_data.writeBit(bit === '1');
    }
    //finally store the number of usefull bits in the last byte of decode_information
    const nBits_special_case = storage_special_case_data.getRemainingBitCount();
    storage_special_case_data.flush();
    //convention: data only contains number of times the symbol occurs
    //            decode_information is [indication, letter] in byte form
    return {
      data: concatArray(storage_special_case_data.data, nBits_special_case),
      decode_information: storage_special_case.data,
    };
  }
  //NORMAL CASE
  //bitWriter object to store encoded bitStream
  const result = new BitWriter();
  const codes: Array<[string, number]> = Array.from(getCodesSizes(charFrequencies));
  //sort the codes according to length first, then alphabetically
  codes.sort(function (a, b) {
    // Compare first value then second
    return a[1] - b[1] || a[0].charCodeAt(0) - b[0].charCodeAt(0);
  });
  const max_code_size = codes[codes.length - 1]![1];
  const canonic_codes = create_canonical_codes(codes);
  const alphabetic = codes.sort(function (a, b) {
    // Compare first value then second
    return a[0].charCodeAt(0) - b[0].charCodeAt(0);
  });
  const last_char = alphabetic[alphabetic.length - 1]![0];
  //iteration over all characters to encode them
  for (const char of String(data)) {
    const bits = String(canonic_codes.get(String(char)));
    //write all bits to bitWriter
    for (const bit of bits) {
      result.writeBit(bit === '1');
    }
  }
  // Keeping track of the number of valid bits in the last byte
  const remainingBits = result.getRemainingBitCount();
  // Complete the final byte with 0 bits to have a whole number of bytes
  result.flush();
  // finish encoded data
  const encoded_data = concatArray(result.getData(), remainingBits);
  // DECODE DATA
  const storage = new BitWriter();
  //decode info is code sizes for every letter, length of size indications is represented in first 3 bits
  if (max_code_size >= 2 ** ASCII_BITS) {
    console.log('code size is too large!');
  }
  const binary_max_size = max_code_size.toString(2);
  let size = binary_max_size.length.toString(2);
  if (size.length !== 3) {
    size = '0'.repeat(3 - size.length) + size;
  }
  // all symbols are encoded using as many bits as are maximally needed
  const fixed_decode_entry_length = binary_max_size.length;
  for (const bit of size) {
    storage.writeBit(bit === '1');
  }
  // followed by byte indicating max char of alphabet
  let last_char_number = last_char.charCodeAt(0).toString(2);
  const end_alphabet = last_char.charCodeAt(0);
  if (last_char_number.length !== 8) {
    last_char_number = '0'.repeat(8 - last_char_number.length) + last_char_number;
  }
  for (const bit of last_char_number) {
    storage.writeBit(bit === '1');
  }
  // construct alphabet in decode info, each symbol needs max_code_size_bits to represent
  for (let i = 0; i < end_alphabet + 1; i++) {
    //check if exists
    if (canonic_codes.has(String.fromCharCode(i))) {
      const length_code = canonic_codes.get(String.fromCharCode(i))!.length;
      let size = length_code.toString(2);
      // zero padding
      if (size.length !== fixed_decode_entry_length) {
        size = '0'.repeat(fixed_decode_entry_length - size.length) + size;
      }
      // store in result
      for (const bit of size) {
        storage.writeBit(bit === '1');
      }
    } else {
      // zeros if not present
      for (let i = 0; i < fixed_decode_entry_length; i++) {
        storage.writeBit(false);
      }
    }
  }
  const nBits = storage.getRemainingBitCount();
  storage.flush();
  let decode_info = new Uint8Array(storage.data);
  //number of usefull bits at the last byte is stored as a last byte of binary_tree, same for the data
  decode_info = concatArray(decode_info, nBits);
  //resolve the promise
  return { data: encoded_data, decode_information: decode_info };
}

/**
 * converts numbers in range [0, 2**ASCII_BITS -1] to binary representation, 8 bits
 * @param num : input number to convert to binary
 * @returns an Array<number> with each element a 1 or a 0
 * e.g. toBits(8) = [0,0,0,0,1,0,0,0]
 */
function LetterToBits(num: number): number[] {
  if (num < 0 || num >= 2 ** ASCII_BITS) {
    throw new Error('Number is out of range for 8 bits: ' + String(num));
  }
  const result: number[] = [];
  for (let i = 7; i >= 0; i--) {
    const bit = (num >> i) & 1;
    result.push(bit);
  }
  return result;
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

/**
 * decode an encoded huffman message
 * @param compressed : all data from the huffman encoding, is the same as the output of the huffman encode function
 * @returns a Buffer with the entire decoded message
 */
export function decode_huffman(compressed: encoded_huffman_type): Buffer {
  let result = '';
  // special case: 1 letter (indicated by zero byte)
  if (compressed.decode_information[0] === 0) {
    const letter = String.fromCharCode(compressed.decode_information[compressed.decode_information.length - 1]!);
    let bits: number[] = [];
    //iterate over data to recombine all bytes to one long bit array
    for (let i = 0; i < compressed.data.length; i++) {
      //special case to exclude added 0 bits in last byte
      if (i === compressed.data.length - 1) {
        const nBits = Number(compressed.data[i]);
        bits = bits.slice(0, bits.length - (8 - nBits));
      } else {
        bits = bits.concat(ByteToBits(Number(compressed.data[i])));
      }
    }
    const size = parseInt(bits.join(''), 2);
    return Buffer.from(letter.repeat(size));
  }
  //NORMAL CASE
  //reconstruct codes with the code sizes given by decode data
  let bits: number[] = [];
  //iterate over decode info to recombine all bytes to one long bit array
  for (let i = 0; i < compressed.decode_information.length; i++) {
    //special case to exclude added 0 bits in last byte
    if (i === compressed.decode_information.length - 1) {
      const nBits = Number(compressed.decode_information[i]);
      bits = bits.slice(0, bits.length - (8 - nBits));
    } else {
      bits = bits.concat(ByteToBits(Number(compressed.decode_information[i])));
    }
  }
  //iterate over bitstream to recreate codes after
  //first 3 bits give bit lengths
  const bit_size = parseInt(bits.slice(0, 3).join(''), 2);
  // next 8 bits give end of alphabet
  const end_alphabet = parseInt(bits.slice(3, 11).join(''), 2);
  const sizes: Array<[string, number]> = [];
  let index = 11;
  for (let i = 0; i < end_alphabet + 1; i++) {
    const code_size = parseInt(bits.slice(index, index + bit_size).join(''), 2);
    index += bit_size;
    if (code_size !== 0) sizes.push([String.fromCharCode(i), code_size]);
  }
  sizes.sort(function (a, b) {
    // Compare first value then second
    return a[1] - b[1] || a[0].charCodeAt(0) - b[0].charCodeAt(0);
  });
  const canonic_codes = create_canonical_codes(sizes, true);
  // reconstruct data by iterating over data
  // let bits_data: number[] = [];
  let curr = '';
  for (let i = 0; i < compressed.data.length - 1; i++) {
    //special case to exclude added 0 bits in last byte
    if (i === compressed.data.length - 2) {
      const nBits = compressed.data[i + 1];
      const byte = ByteToBits(Number(compressed.data[i])).slice(0, nBits);
      for (const bit of byte) {
        curr += String(bit);
        if (canonic_codes.has(curr)) {
          result += canonic_codes.get(curr);
          curr = '';
        }
      }
    } else {
      const byte = ByteToBits(Number(compressed.data[i]));
      for (const bit of byte) {
        curr += String(bit);
        if (canonic_codes.has(curr)) {
          result += canonic_codes.get(curr);
          curr = '';
        }
      }
    }
  }
  return Buffer.from(result);
}
