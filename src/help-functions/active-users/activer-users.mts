// @author Luna Mei Baeyens
// @date 2023-11-25

import type { Login } from '../type-parsing/data-parser.mjs';

const activeUsers: Login[] = [];

/**
 * Returns all active users.
 */
export function getActiveUsers(): Login[] {
  return activeUsers;
}

/**
 * Adds a new active user to the list.
 */
export function addActiveUser(user: Login) {
  activeUsers.push(user);
}

/**
 * Removes a user from the active users list when they log out.
 */
export function removeActiveUser(user: Login) {
  activeUsers.filter((currentUser) => currentUser !== user);
}
