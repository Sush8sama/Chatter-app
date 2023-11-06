//@author Kobe Raspoet
//@date 06-11-2023

import { expect, describe, it } from 'vitest';
import type { DatabaseMessages, Message } from './interfaces.mjs';
import { Query } from './queries.mjs';
import { promises, unlinkSync } from 'fs';

describe('the database manages the messages', () => {
  it('can add a new message to the database', async () => {
    try {
      unlinkSync('./src/database/database-test/database-messages-test/06-11-3023.json');
    } catch (error) {
      console.log(error);
    }
    const msg: Message = {
      M_id: 'testMessage',
      time: '06-11-3023',
      sender: 'testSender',
      msg: 'message',
      channel: 'testChannel',
    };
    const db = new Query(
      './src/database/database-test/database-clients-channels.json',
      './src/database/database-test/database-messages-test',
    );
    await db.addMessage(msg);
    let file = await promises.readFile('./src/database/database-test/database-messages-test/06-11-3023.json', 'utf8');
    let database = JSON.parse(file) as DatabaseMessages;
    expect(database).toEqual({ messages: new Array(msg) });
    expect(await db.getMessage(msg.M_id)).toEqual(msg);
    await db.removeMessage(msg.M_id);
    file = await promises.readFile('./src/database/database-test/database-messages-test/06-11-3023.json', 'utf8');
    database = JSON.parse(file) as DatabaseMessages;
    expect(database.messages.length).toEqual(0);
  });
});
