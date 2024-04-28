// @author Abtin Mojarad
// @date 20-03-20424
import type { Message } from './interfaces.mjs';

export class BTreeNode {
  values: Message[];
  children: BTreeNode[];
  isLeaf: boolean;
  parent: BTreeNode | null;

  constructor(isLeaf: boolean) {
    this.values = [];
    this.children = [];
    this.isLeaf = isLeaf;
    this.parent = null;
  }

  // length of the node
  getLength(): number {
    return this.values.length;
  }

  addValue(value: Message): void {
    let pos = 0;
    while (pos < this.getLength() && new Date(this.values[pos]!.time).getTime() < new Date(value.time).getTime()) {
      pos++;
    }
    this.values.splice(pos, 0, value);
  }

  removeValue(pos: number): Message | null {
    if (pos >= this.getLength()) {
      return null;
    }
    return this.values.splice(pos, 1)[0]!;
  }

  addChild(node: BTreeNode, pos: number): void {
    this.children.splice(pos, 0, node);
    node.parent = this;
  }

  removeChild(pos: number): BTreeNode | null {
    if (pos >= this.children.length) {
      return null;
    }
    return this.children.splice(pos, 1)[0]!;
  }
}

export class BTree {
  root: BTreeNode;
  degree: number;

  constructor(degree: number) {
    this.root = new BTreeNode(true);
    this.degree = degree;
  }

  // search a message in the B-tree, starting from the root node
  search(time: string, node: BTreeNode = this.root, results: Message[] = []): Message[] | null {
    let i = 0;
    while (i < node.values.length && new Date(time).getTime() > new Date(node.values[i]!.time).getTime()) {
      i++;
    }

    if (i < node.values.length && new Date(time).getTime() === new Date(node.values[i]!.time).getTime()) {
      return [node.values[i]!];
      //return [node.values[i] as Message];
    }
    // If message wasn't found given the time, return all messages in the node + closest message in the parent node
    if (node.isLeaf) {
      for (const message of node.values) {
        results.push(message);
      }
      let closestMessage;
      let closestDifference = Number.MAX_SAFE_INTEGER;

      for (const message of node.parent!.values) {
        const messageTime = new Date(message.time).getTime();
        const difference = Math.abs(messageTime - new Date(time).getTime());

        if (difference < closestDifference) {
          closestDifference = difference;
          closestMessage = message;
        }
      }
      if (closestMessage) {
        results.push(closestMessage);
      }
      return results;
    }
    let child = 0;
    while (child < node.getLength() && new Date(node.values[child]!.time).getTime() < new Date(time).getTime()) {
      child++;
    }
    // search in the children of the node
    return this.search(time, node.children[child]);
  }

  insert(message: Message): void {
    const root = this.root;
    // Check if node is full
    if (root.getLength() === 2 * this.degree - 1) {
      // Create new node for splitting
      const newRoot = new BTreeNode(false);
      this.root = newRoot;
      newRoot.addChild(root, 0);
      this.splitChild(root, newRoot, 1);
      this.insertNonFull(newRoot, message);
    } else {
      this.insertNonFull(root, message);
    }
  }

  splitChild(child: BTreeNode, parent: BTreeNode, index: number): void {
    const newChild = new BTreeNode(child.isLeaf);
    for (let k = 1; k < this.degree; k++) {
      // Pass messages from old child to new child
      newChild.addValue(child.removeValue(this.degree)!);
    }

    if (!child.isLeaf) {
      for (let k = 1; k <= this.degree; k++) {
        // Pass children from old child to new child
        newChild.addChild(child.removeChild(this.degree) as BTreeNode, k - 1);
      }
    }
    // add new child to parent
    parent.addChild(newChild, index);
    parent.addValue(child.removeValue(this.degree - 1)!);
    parent.isLeaf = false;
  }

  // insert a new message into a non-full node
  insertNonFull(node: BTreeNode, message: Message): void {
    if (node.isLeaf) {
      node.addValue(message);
      return;
    }
    let temp = node.getLength();
    while (temp >= 1 && new Date(message.time).getTime() < new Date(node.values[temp - 1]!.time).getTime()) {
      temp = temp - 1;
    }
    // Check if node is full
    if (node.children[temp]?.getLength() === 2 * this.degree - 1) {
      this.splitChild(node.children[temp]!, node, temp + 1);
      if (new Date(message.time).getTime() > new Date(node.values[temp]!.time).getTime()) {
        temp = temp + 1;
      }
    }
    this.insertNonFull(node.children[temp]!, message);
  }
}
