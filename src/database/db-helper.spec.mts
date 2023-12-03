// @author Lars Jacobs, Wouter Lambrecht
// @date 2023-11-27

import { describe, expect, it } from 'vitest';
import {
  createSeparateFiles,
  createTestDb,
  deleteTestDb,
  generateRandomFileId,
  getDatabaseDirectory,
  getProductionDb,
  getProjectDirectory,
  mkdirAdv,
} from './db-helper.mjs';
import path from 'path';
import { Query } from './queries.mjs';
import { existsSync, rmSync, writeFileSync } from 'fs';

describe('Db helper', () => {
  it('should return the correct path to the project root directory', () => {
    const received = getProjectDirectory();
    const currectDir = __dirname.split('team-07')[0];
    if (currectDir === undefined) throw new Error('Project location not found');
    const expected = path.join(currectDir, 'team-07').trim();
    expect(received).toEqual(expected);
  });

  it('should return the correct path to the production database', () => {
    const received = getDatabaseDirectory();
    const result = received.split('team-07')[1];
    const expected = path.join(' ', 'database-files').trim();
    expect(result).toEqual(expected);
  });

  it('should return a Query object with correct path', () => {
    const projectLocation = path.resolve('.').split('team-07')[0];
    if (projectLocation === undefined) throw new Error('Project location not found');
    const client_channels = path.join(projectLocation, 'team-07', 'database-files', 'database-clients-channels.json');
    const messages = path.join(projectLocation, 'team-07', 'database-files', 'database-messages');
    const shared_files = path.join(projectLocation, 'team-07', 'database-files', 'database-shared-files');
    expect(getProductionDb()).toEqual(new Query(client_channels, messages, shared_files));
  });

  it('should create a directory and delete previous contents if it already existed', () => {
    const projectLocation = path.resolve('.').split('team-07')[0];
    if (projectLocation === undefined) throw new Error('Project location not found');
    const dir = path.join(projectLocation, 'team-07', 'database-files', 'test');
    mkdirAdv(dir);
    expect(existsSync(dir)).toEqual(true);

    const file = path.join(dir, 'test.txt');
    const content = 'test';
    writeFileSync(file, content);
    expect(existsSync(file)).toEqual(true);

    mkdirAdv(dir);
    expect(existsSync(dir)).toEqual(true);
    expect(existsSync(file)).toEqual(false);

    rmSync(dir, { recursive: true });
    expect(existsSync(dir)).toEqual(false);
  });

  it('should create and delete a unique temporary test db', () => {
    const uniqueIdentifier = createSeparateFiles(__filename);
    const fileExtension = __filename.split('.').pop();
    expect(uniqueIdentifier).toEqual('-' + fileExtension);
    const testDbPath = 'dh-helper-test' + uniqueIdentifier;
    createTestDb(testDbPath);
    const dbPath = path.join(getProjectDirectory(), testDbPath);
    let dbExists = existsSync(dbPath);
    expect(dbExists).toEqual(true);
    deleteTestDb(testDbPath);
    dbExists = existsSync(dbPath);
    expect(dbExists).toEqual(false);
  });

  it('should return a unique identifier for a file', () => {
    const jsFile = 'test.mjs';
    const tsFile = 'test.mts';
    expect(createSeparateFiles(jsFile)).toEqual('-mjs');
    expect(createSeparateFiles(tsFile)).toEqual('-mts');
  });

  it('should generate a random file id', () => {
    const userId = 'abc';
    const res = generateRandomFileId(userId);
    expect(res.length).toBeGreaterThan(7);
  });
});
