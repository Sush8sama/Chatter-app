// //@author Hanzhe Wang
// //@date 20-11-2023

import { expect, describe, it } from 'vitest';
import type { Message } from '../database/interfaces.mjs';
import { Query } from '../database/queries.mjs';
import { messageLookup } from './message-lookup.mjs';

describe('message lookup', () => {
  const db_channels = './database-files/database-test/message-lookup-test/test1.json';
  const db_messages = './database-files/database-test/message-lookup-test/messages';

  const db = new Query(db_channels, db_messages, '');

  const msg1: Message = {
    M_id: 'testmsg1',
    time: '08-14-2024 02:35',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };
  const msg2: Message = {
    M_id: 'testmsg2',
    time: '08-14-2024 02:59',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };
  const msg3: Message = {
    M_id: 'testmsg3',
    time: '08-14-2024 04:33',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };
  const msg4: Message = {
    M_id: 'testmsg4',
    time: '08-14-2024 05:11',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg5: Message = {
    M_id: 'testmsg5',
    time: '08-14-2024 05:46',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg6: Message = {
    M_id: 'testmsg6',
    time: '08-14-2024 07:18',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg7: Message = {
    M_id: 'testmsg7',
    time: '08-14-2024 09:05',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg8: Message = {
    M_id: 'testmsg8',
    time: '08-14-2024 15:55',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  const msg9: Message = {
    M_id: 'testmsg9',
    time: '08-14-2024 19:05',
    sender: 'Keseki',
    msg: 'HBD',
    channel: 'testMessageLookup',
  };

  db.addChannel({
    name: 'testMessageLookup',
    id: 'testMessageLookup',
    users: [],
    messages: [],
    files: [],
  });

  it('Works on a channel without messages', () => {
    const arrayEmpty = messageLookup('08-14-2024 15:00', 'testMessageLookup', db_channels, db_messages, ''); // works on a channel without messages.
    expect(arrayEmpty).toEqual([]);
  });

  it('Works on a chanel with a single message', () => {
    db.addMessage(msg1);
    db.storeAllMessages();

    const arraySingle = messageLookup('08-14-2024 15:00', 'testMessageLookup', db_channels, db_messages, '');
    expect(arraySingle).toEqual([msg1]);
  });

  it('Works on a channel with two messages', () => {
    db.addMessage(msg2);
    db.storeAllMessages();
    const arrayDouble = messageLookup('08-14-2024 15:00', 'testMessageLookup', db_channels, db_messages, '');
    expect(arrayDouble).toEqual([msg2, msg1]);
  });

  it('Works on a channel with multiple messages', () => {
    db.addMessage(msg3);
    db.addMessage(msg4);
    db.addMessage(msg5);
    db.addMessage(msg6);
    db.addMessage(msg7);
    db.addMessage(msg8);
    db.addMessage(msg9);
    db.storeAllMessages();

    const array1 = messageLookup('08-14-2024 15:00', 'testMessageLookup', db_channels, db_messages, '');
    const array2 = messageLookup('08-14-2024 10:00', 'testMessageLookup', db_channels, db_messages, '');
    const array3 = messageLookup('08-14-2024 00:00', 'testMessageLookup', db_channels, db_messages, '');
    const array4 = messageLookup('08-15-2024 00:00', 'testMessageLookup', db_channels, db_messages, '');
    const array5 = messageLookup('08-14-2024 05:46', 'testMessageLookup', db_channels, db_messages, '');

    expect(array1).toEqual([msg8, msg6, msg7, msg9]);
    expect(array2).toEqual([msg7, msg5, msg6, msg8, msg9]);
    expect(array3).toEqual([msg1, msg2, msg3]);
    expect(array4).toEqual([msg9, msg7, msg8]);
    expect(array5).toEqual([msg5, msg3, msg4, msg6, msg7]);
    // db.removeChannel('testMessageLookup'); // so that subsequent tests can be excecuted with the same json files!
  });
});
