import { stringHash } from '../stringhash/stringhash.mjs';
import murmurHash3 from 'murmurhash';

// Hashtable consists of keys and values.
// The keys are hashed attributes of the database that is used as index.
// The values are tuples from the database.
export class Hashtable {
  values: Record<string, { [key: string]: string }>;
  length: number;

  constructor() {
    // Represents the hashtable (key + values)
    this.values = {};
    // length of the hashtable (values object)
    this.length = 0;
  }

  calculateHash(key: string) {
    // Find better (Murmurhash)?
    return murmurHash3(key);
  }

  add(key: string, value: string) {
    const hash = this.calculateHash(key); // Change hash function with something more efficient (see above function)
    // If the hashtable doesn't have a hash propery yet => initialize it
    if (!Object.prototype.hasOwnProperty.call(this.values, hash)) {
      this.values[hash] = {};
    }
    if (!Object.prototype.hasOwnProperty.call(this.values[hash], key)) {
      this.length++;
    }
    this.values[hash]![key] = value;
  }

  search(key: string): string {
    const hash = this.calculateHash(key);
    if (
      Object.prototype.hasOwnProperty.call(this.values, hash) &&
      Object.prototype.hasOwnProperty.call(this.values[hash], key)
    ) {
      return this.values[hash]![key]!;
    } else {
      return '';
    }
  }
}
