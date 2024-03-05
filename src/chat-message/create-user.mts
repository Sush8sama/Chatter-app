// @author Luna Mei Baeyens
// @date 2023-11-21

import type { User } from '../database/interfaces.mjs';
import type { Query } from '../database/queries.mjs';

/**
 * !TEMPORARILY!
 * Creates a new user.
 * Takes a string (userID) and the database as input.
 */
export async function createUser(newUser: string, db: Query) {
  const userToAdd: User = {
    user: newUser,
    username: newUser,
    hashed_pass: 'passwoord',
    salt: 'salt',
    channels: [],
    friends: [],
    friend_requests: [],
    invites: [],
    last_seen: new Date(Date.now()).toUTCString(),
  };
  db.loadUsersAndChannels();
  db.addUser(userToAdd);
  await db.saveUsersAndChannels();
}
