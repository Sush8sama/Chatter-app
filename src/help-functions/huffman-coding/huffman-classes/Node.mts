// @author Kobe Raspoet
// @date 30-10-2023

//Node object to represent binary tree
export class Node {
  //letter belonging to this node, use '' when none belong to it
  letter: string;
  //frequency of the letter in the original text
  count: number;
  //Node above this Node
  parent: Node | undefined;
  //Child Node at 0 path
  left: Node | undefined;
  //Child Node at 1 path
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
