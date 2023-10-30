// @author Kobe Raspoet
// @date 30-10-2023

export class Node {
  letter: string;
  count: number;
  parent: Node | undefined;
  left: Node | undefined;
  right: Node | undefined;
  constructor(letter: string, count: number) {
    this.letter = letter;
    this.count = count;
  }
  getLetter() {
    return this.letter;
  }
  addLeft(n: Node) {
    this.left = n;
  }
  addRight(n: Node) {
    this.right = n;
  }
  addParent(n: Node) {
    this.parent = n;
  }
}
