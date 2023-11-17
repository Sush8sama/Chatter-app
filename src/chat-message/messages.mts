import { Query } from '../database/queries.mjs';

const db: Query = new Query(
  './database-files/database-clients-channels.json',
  './database-files/database-test/database-messages-test',
);

//export function handleMessage(message: MessageInfo) {}
