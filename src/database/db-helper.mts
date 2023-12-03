// @author Wouter Lambrecht
// @date 2023-11-27

import path from 'path';
import { Query } from './queries.mjs';
import fs from 'fs';
import type { UserId } from '../protocol/proto.mjs';
import { passwordHash } from '../Password-Hash/password-hash.mjs';

/**
 * Returns the path to the project root directory.
 */
export function getProjectDirectory(): string {
  const teamName = 'team-07';
  const projectName = teamName;
  const projectLocation = path.resolve('.').split(projectName)[0];
  if (projectLocation === undefined) throw new Error('Project location not found');
  return path.resolve(projectLocation, projectName);
}

/**
 * Returns the path to the production database directory.
 */
export function getDatabaseDirectory(): string {
  const projectLocation = getProjectDirectory();
  return path.join(projectLocation, 'database-files');
}

/**
 * Returns the production database.
 */
export function getProductionDb(): Query {
  const dbPath = getDatabaseDirectory();
  return new Query(
    path.join(dbPath, 'database-clients-channels.json'),
    path.join(dbPath, 'database-messages'),
    path.join(dbPath, 'database-shared-files'),
  );
}

/**
 * Creates a directory. If the directory already exists, it is first removed.
 */
export function mkdirAdv(dir: string): void {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true });
  }
  fs.mkdirSync(dir);
}

/**
 * Creates a new test database and fills it with the necessary files and data to get a minimal Query instance running.
 * Can be deleted afterwards with deleteTestDb() (see below).
 * @param relPath The path to the test database, relative to the project root.
 */
export function createTestDb(relPath: string): Query {
  const dbPath = path.join(getProjectDirectory(), relPath);
  const messages = path.join(dbPath, 'database-messages');
  const shared_files = path.join(dbPath, 'database-shared-files');
  const client_channels = path.join(dbPath, 'database-clients-channels.json');
  mkdirAdv(dbPath);
  mkdirAdv(messages);
  mkdirAdv(shared_files);
  fs.writeFileSync(client_channels, JSON.stringify({ clients: [], channels: [] }));
  return new Query(client_channels, messages, shared_files);
}

/**
 * Deletes a test database created with createTestDb().
 * @param relPath The path to the test database, relative to the project root.
 */
export function deleteTestDb(relPath: string): void {
  const dbPath = path.join(getProjectDirectory(), relPath);
  fs.rmSync(dbPath, { recursive: true });
}

/**
 * Create a unique file name for the js tests and ts tests.
 */
export function createSeparateFiles(fileName: string): string {
  if (fileName.endsWith('.mjs')) {
    return '-mjs';
  } else {
    return '-mts';
  }
}

/**
 * Generate a random file ID.
 * Adds a random number to the end of the userId to ensure uniqueness between files from the same user.
 */
export function generateRandomFileId(userId: UserId, extraNumbers: number = 7): string {
  const hashedUserId = passwordHash(userId).toString();
  return (
    hashedUserId +
    Math.random()
      .toString()
      .slice(2, 2 + extraNumbers)
  );
}
