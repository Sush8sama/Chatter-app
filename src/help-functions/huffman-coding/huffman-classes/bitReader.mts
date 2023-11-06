// @author Kobe Raspoet
// @date 2023-11-1

//object that can store sequence of bits
export class BitReader {
  //array with all bits
  data: number[];

  constructor(data: number[]) {
    this.data = data;
  }
  readBit() {
    const result = this.data.shift();
    return result;
  }
  readLetter() {
    const result: number[] = [];
    for (let i = 0; i < 7; i++) {
      result.push(Number(this.data.shift()));
    }
    return result;
  }
}
