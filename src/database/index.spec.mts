import { expect, describe, it } from 'vitest';
import { HashIndexObject } from './index.mjs';
import { readFileSync } from 'fs';
import type { DatabaseClientsChannels } from './interfaces.mjs';

describe('Create a correct hashtable for a given database and efficiëntly seach in it', () => {
  const path = './database-files/database-test/database-index-test/database-index-test.json';
  const testDatabase = readFileSync(path, 'utf-8');
  const parsedData = JSON.parse(testDatabase) as DatabaseClientsChannels;

  it('can add values to the hashtable and retrieve the correct value from it', () => {
    const hashtable = new HashIndexObject();
    for (const client of parsedData.clients) {
      hashtable.add(client.user, client);
      expect(hashtable.search(client.user)).toEqual(client);
      hashtable.remove(client.user);
      expect(hashtable.search(client.user)).toEqual(undefined);
    }
    expect(hashtable.length).toEqual(0);
  });
});
