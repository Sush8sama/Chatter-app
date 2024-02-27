// @author Kobe Raspoet
// @date 2023-11-1

/**
 *
 * @param a : Uint8Array to wich we want to add b
 * @param b : byte number to add to a
 * @returns concatenated Uint8Array
 */
export function concatArray(a: Uint8Array, b: number) {
  const c = new Uint8Array(a.length + 1);
  c.set(a, 0);
  c[a.length] = b;
  return c;
}

//object that can store sequence of bits
export class BitWriter {
  //array with all bytes thusfar
  data: Uint8Array;
  //current value of next byte
  outByte: number;
  //number of bits written in outByte
  outCount: number;
  constructor() {
    this.data = new Uint8Array();
    this.outByte = 0;
    this.outCount = 0;
  }
  //return the array
  getData() {
    return this.data;
  }
  //number of used bits in current byte
  getRemainingBitCount() {
    return this.outCount;
  }
  //add a bit to the sequence
  writeBit(bit: boolean) {
    if (this.outCount === 8) {
      this.data = concatArray(this.data, this.outByte);
      this.outByte = 0;
      this.outCount = 0;
    }
    this.outByte = (this.outByte << 1) | (bit ? 1 : 0);
    this.outCount += 1;
  }
  //complete last byte with 0 bits
  flush() {
    if (this.outCount > 0) {
      if (this.outCount < 8) {
        const diff = 8 - this.outCount;
        this.outByte <<= diff;
      }
      this.data = concatArray(this.data, this.outByte);
    }
  }
}
