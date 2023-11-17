import { Query } from '../database/queries.mjs';

export interface MessageInfo {
  M_id: string;
  time: string;
  sender: string;
  to: string;
  msg: string;
}

const db: Query = new Query(
  './database-files/database-clients-channels.json',
  './database-files/database-test/database-messages-test',
);

export function handleMessage(message: MessageInfo) {}
