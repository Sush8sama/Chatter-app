// @author Luna Mei Baeyens
// @date 2023-11-21

import type { User } from '../database/interfaces.mjs';
import type { Query } from '../database/queries.mjs';
import type { UserInfo } from '../help-functions/type-parsing/protocol-types.mjs';

export function createUser(newUser: UserInfo, db: Query) {
  const userToAdd: User = {
    user: newUser.user,
    hashed_pass: 'passwoord',
    channels: [],
    last_seen: new Date(Date.now()).toUTCString(),
    self_destruct: new Date(Date.now()).toUTCString(),
  };
  db.loadUsersAndChannels();
  db.addUser(userToAdd);
  db.saveUsersAndChannels();
}
