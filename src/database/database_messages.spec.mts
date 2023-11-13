//@author Kobe Raspoet
//@date 06-11-2023

import { expect, describe, it } from 'vitest';
import type { DatabaseMessages, Message } from './interfaces.mjs';
import { Query } from './queries.mjs';
import { promises, writeFileSync } from 'fs';

describe('the database manages the messages', () => {
  it('can add a new message to the database', async () => {
    let file_name = '';
    if (__filename.endsWith('js')) {
      file_name = './src/database/database-test/database-messages-test-js/06-11-3023.json';
    } else {
      file_name = './src/database/database-test/database-messages-test-ts/06-11-4023.json';
    }
    try {
      writeFileSync(file_name, '{"messages": [] }');
    } catch (error) {
      console.log('file does not exist yet');
    }
    const msg: Message = {
      M_id: 'testMessageTs',
      time: '06-11-4023',
      sender: 'testSender',
      msg: 'message',
      channel: 'testChannel',
    };
    if (__filename.endsWith('js')) {
      msg.M_id = 'testMessageJs';
      msg.time = '06-11-3023';
    }
    const test_id: string = __filename.endsWith('js') ? 'js' : 'ts';
    const db = new Query(
      './src/database/database-test/database-clients-channels.json',
      './src/database/database-test/database-messages-test-' + test_id,
    );
    await db.addMessage(msg);
    let file = await promises.readFile(file_name, 'utf8');
    let database = JSON.parse(file) as DatabaseMessages;
    expect(database).toEqual({ messages: new Array(msg) });
    const result = await db.getMessage(msg.M_id);
    expect(result).toEqual(msg);
    await db.removeMessage(msg.M_id);
    file = await promises.readFile(file_name, 'utf8');
    database = JSON.parse(file) as DatabaseMessages;
    expect(database.messages.length).toEqual(0);
  });
});
