// @author Kobe Raspoet
// @date 30-10-2023

function concatTypedArrays(a: Uint8Array, b: number) {
  // a, b TypedArray of same type
  const c = new Uint8Array(a.length + 1);
  c.set(a, 0);
  c[a.length] = b;
  return c;
}

export class BitWriter {
  data;
  outByte;
  outCount;
  constructor() {
    this.data = new Uint8Array();
    this.outByte = 0;
    this.outCount = 0;
  }

  getData() {
    return this.data;
  }

  getRemainingBitCount() {
    return this.outCount;
  }

  writeBit(bit: boolean) {
    if (this.outCount === 8) {
      this.data = concatTypedArrays(this.data, this.outByte);
      this.outCount = 0;
    }
    this.outByte = (this.outByte << 1) | (bit ? 1 : 0);
    this.outCount += 1;
  }

  flush() {
    if (this.outCount > 0) {
      if (this.outCount < 8) {
        const diff = 8 - this.outCount;
        this.outByte <<= diff;
      }
      this.data = concatTypedArrays(this.data, this.outByte);
    }
  }
}
