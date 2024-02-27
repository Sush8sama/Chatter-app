import { expect, describe, it, afterAll } from 'vitest';
import { createSeparateFiles, getProjectDirectory, mkdirAdv } from '../../database/db-helper.mjs';
import path from 'path';

import { generateSymmetricKeyFromPassword } from './symmetric-encryption.mjs';
import { rmSync } from 'fs';

const projectLocation = getProjectDirectory();
const identifier = createSeparateFiles(__filename);
const testDir = 'tmp-encr-keys' + identifier;
const absTestDir = path.join(projectLocation, testDir);
mkdirAdv(absTestDir);

describe('Symmetric encryption', () => {
  it('Generates a key based on a password', () => {
    const key = generateSymmetricKeyFromPassword('password');
    expect(key.length).toBeGreaterThan(0);
    expect(key).toEqual(generateSymmetricKeyFromPassword('password'));
  });
});

afterAll(() => {
  rmSync(absTestDir, { recursive: true });
});
