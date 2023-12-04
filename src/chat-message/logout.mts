// @author Luna Mei Baeyens, Joran Dams
// @date 2023-11-20

import type { Query } from '../database/queries.mjs';
import type { LogoutInfo } from '../help-functions/type-parsing/protocol-types.mjs';

/**
 * Logs a user out.
 * Takes LogoutInfo and the database as input.
 */
export function clientLogout(user: LogoutInfo, db: Query) {
  db.loadUsersAndChannels();
  const currUser = db.getUser(user);
  if (currUser !== undefined) {
    currUser.last_seen = new Date(Date.now()).toLocaleString('en-GB', { timeZone: 'Europe/Brussels' });
    db.updateUser(currUser);
  }
  db.saveUsersAndChannels();
}
