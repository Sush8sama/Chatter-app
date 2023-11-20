// @author Luna Mei Baeyens, Joran Dams
// @date 2023-11-20

import type { Query } from '../database/queries.mjs';
import { getTime } from '../help-functions/messages/help-functions-messages.mjs';
import type { LogoutInfo } from '../help-functions/type-parsing/protocol-types.mjs';

export function clientLogout(user: LogoutInfo, db: Query) {
  const currUser = db.getUser(user.user);
  if (currUser !== undefined) {
    currUser.last_seen = getTime();
    db.updateUser(currUser);
  }
}
