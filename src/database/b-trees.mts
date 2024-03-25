export class BTreeNode {
  keys: Date[];
  children: BTreeNode[];
  parent: BTreeNode;

  constructor() {
    this.keys = [];
    this.children = [];
    this.parent = new BTreeNode();
  }

  isLeaf(): boolean {
    return this.children.length === 0;
  }
}

export class BTree {
  root: BTreeNode;

  constructor() {
    this.root = new BTreeNode();
  }

  search(key: Date, node: BTreeNode = this.root): Date[] {
    let i = 0;
    while (i < node.keys.length && key.getTime() > node.keys[i]!.getTime()) {
      i++;
    }
    if (i < node.keys.length && key.getTime() === node.keys[i]!.getTime()) {
      return node;
    }

    if (node.isLeaf()) {
      return node;
    } else {
      return this.search(key, node.children[i]);
    }
  }

  insert(key: Date): void {
    let node = this.root;
    if (node.keys.length === 5) {
      const newRoot = new BTreeNode();
      newRoot.children.push(this.root);
      this.splitChild(newRoot, 0);
      this.root = newRoot;
      node = newRoot;
    }
    this.insertNonFull(node, key);
  }

  insertNonFull(node: BTreeNode, key: Date): void {
    let i = node.keys.length - 1;
    if (node.isLeaf()) {
      while (i >= 0 && key.getTime() < node.keys[i]!.getTime()) {
        node.keys[i + 1] = node.keys[i] as Date;
        i--;
      }
      node.keys[i + 1] = key;
    } else {
      while (i >= 0 && key.getTime() < node.keys[i]!.getTime()) {
        i--;
      }
      i++;
      if (node.children[i]!.keys.length === 5) {
        this.splitChild(node, i);
        if (key.getTime() > node.keys[i]!.getTime()) {
          i++;
        }
      }
      this.insertNonFull(node.children[i]!, key);
    }
  }

  splitChild(parent: BTreeNode, index: number): void {
    const child = parent.children[index] as BTreeNode;
    const newChild = new BTreeNode();
    parent.keys.splice(index, 0, child.keys[2] as Date);
    parent.children.splice(index + 1, 0, newChild);
    newChild.keys = child.keys.splice(3, 2);
    newChild.parent = parent;
    if (!child.isLeaf()) {
      newChild.children = child.children.splice(3, 3);
    }
  }

  // Other methods like delete, traverse, etc. can be implemented here
}
