import { stringHash } from '../stringhash/stringhash.mjs';
// import murmurHash3 from 'murmurhash';
import type { Message, User } from './interfaces.mjs';
import type { Channel } from './interfaces.mjs';
import { debug } from 'console';

// Hashtable consists of keys and values.
// The keys are hashed attributes of the database that is used as index.
// The values are tuples from the database.

export function calculateHash(key: string) {
  // Find better (Murmurhash)?
  return stringHash(key);
}
export class HashIndexObject {
  hashtable: Record<string, { [key: string]: User | Channel }>;
  length: number;

  constructor() {
    // Represents the hashtable (key + values)
    this.hashtable = {};
    // length of the hashtable (values object)
    this.length = 0;
  }

  calculateHash(key: string) {
    // Find better (Murmurhash)?
    return stringHash(key);
  }

  add(key: string, value: User | Channel) {
    const hash = this.calculateHash(key); // Change hash function with something more efficient (see above function)
    // If the hashtable doesn't have a hash propery yet => initialize it
    if (!Object.prototype.hasOwnProperty.call(this.hashtable, hash)) {
      this.hashtable[hash] = {};
    }
    if (!Object.prototype.hasOwnProperty.call(this.hashtable[hash], key)) {
      this.length++;
    }
    this.hashtable[hash]![key] = value;
  }

  search(key: string): User | Channel | Message[] | undefined {
    const hash = this.calculateHash(key);
    if (
      Object.prototype.hasOwnProperty.call(this.hashtable, hash) &&
      Object.prototype.hasOwnProperty.call(this.hashtable[hash], key)
    ) {
      return this.hashtable[hash]![key]!;
    } else {
      return;
    }
  }

  remove(key: string) {
    if (this.search(key) === undefined) {
      debug('Key-pair does not exist in hashtable');
      return false;
    }
    const hash = this.calculateHash(key);
    delete this.hashtable[hash]![key];
    this.length--;
    return true;
  }

  clear_all() {
    this.hashtable = {};
    this.length = 0;
  }

  // Collsion handling
}

// export class HashIndexObjectMessage {
//   hashtable: Record<string, { [key: string]: [Message, number] }>;
//   length: number;

//   constructor() {
//     // Represents the hashtable (key + values)
//     this.hashtable = {};
//     // length of the hashtable (values object)
//     this.length = 0;
//   }

//   add(key: string, value: [Message, number]) {
//     const hash = this.calculateHash(key); // Change hash function with something more efficient (see above function)
//     // If the hashtable doesn't have a hash propery yet => initialize it
//     if (!Object.prototype.hasOwnProperty.call(this.hashtable, hash)) {
//       this.hashtable[hash] = {};
//     }
//     if (!Object.prototype.hasOwnProperty.call(this.hashtable[hash], key)) {
//       this.length++;
//     }
//     this.hashtable[hash]![key] = value;
//   }

//   search(key: string): [Message, number] | undefined {
//     const hash = this.calculateHash(key);
//     if (
//       Object.prototype.hasOwnProperty.call(this.hashtable, hash) &&
//       Object.prototype.hasOwnProperty.call(this.hashtable[hash], key)
//     ) {
//       return this.hashtable[hash]![key]!;
//     } else {
//       return;
//     }
//   }

//   remove(key: string) {
//     if (this.search(key) === undefined) {
//       debug('Key-pair does not exist in hashtable');
//       return false;
//     }
//     const hash = this.calculateHash(key);
//     delete this.hashtable[hash]![key];
//     this.length--;
//     return true;
//   }

//   clear_all() {
//     this.hashtable = {};
//     this.length = 0;
//   }
// }
// export class HashIndexObjectMessages {
//   hashtable: Map<number, Message>;

//   constructor() {
//     // Represents the hashtable (key + values)
//     this.hashtable = new Map<number, Message>();
//     // length of the hashtable (values object)
//   }

//   calculateHash(key: string) {
//     // Find better (Murmurhash)?
//     return stringHash(key);
//   }

//   add(key: string, value: Message) {
//     let hash = this.calculateHash(key); // Change hash function with something more efficient (see above function)
//     // If the hashtable doesn't have a hash propery yet => initialize it
//     while (this.hashtable.get(hash) !== null) {
//       hash += 1;
//     }
//     this.hashtable.set(hash, value);
//   }

//   search(key: string): Message | undefined {
//     const hash = this.calculateHash(key);
//     return this.hashtable.get(hash);
//   }

//   remove(key: string) {
//     if (this.search(key) === undefined) {
//       debug('Key-pair does not exist in hashtable');
//       return false;
//     }
//     const hash = this.calculateHash(key);
//     this.hashtable.delete(hash);
//     return true;
//   }
// }
// Collsion handling
