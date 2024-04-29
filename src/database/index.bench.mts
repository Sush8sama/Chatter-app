import { describe, bench } from 'vitest';
import type { Message } from './interfaces.mjs';
import { messageLookupWithDB, messageLookupWithDBHybrid } from '../message-lookup/message-lookup.mjs';
import { Query } from './queries.mjs';
import { MockIWebSocket } from '../protocol/__mock__/ws-mock.mjs';

describe('message lookup', async () => {
  const db = new Query(
    'database-files/database-test/index-bench-test/test1.json',
    './database-files/database-test/index-bench-test/messages',
    '',
  );

  // Initial time
  const initialTime = new Date('08/08/2024 02:35');
  const minuteInMillis = 60000; // 1 minute in milliseconds
  const amountMessages = [10, 100, 1000];
  const maxRandomIncrement = 1000; // Maximum random increment in minutes

  // Create channels CORRECT
  for (const amount of amountMessages) {
    db.addChannel({
      name: 'testBenchIndexingUniform' + String(amount),
      id: 'testBenchIndexingUniform' + String(amount),
      users: [],
      messages: [],
      files: [],
    });

    db.addChannel({
      name: 'testBenchIndexingRandom' + String(amount),
      id: 'testBenchIndexingRandom' + String(amount),
      users: [],
      messages: [],
      files: [],
    });
  }

  await db.saveUsersAndChannels();

  const ws: MockIWebSocket = new MockIWebSocket('https://test');

  // Create messages
  for (const amount of amountMessages) {
    for (let i = 0; i < amount; i++) {
      const currentTime = new Date(initialTime.getTime() + i * minuteInMillis);
      const formattedTime = `${currentTime.toLocaleDateString()}, ${currentTime
        .getHours()
        .toString()
        .padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`;

      const message: Message = {
        M_id: String(i + 1),
        time: formattedTime,
        sender: 'Keseki',
        msg: 'HBD',
        channel: 'testBenchIndexingUniform' + String(amount),
      };

      await db.addMessage(message);
    }
    await db.storeAllMessages();

    await new Promise((r) => setTimeout(r, 50));
    bench(`BinarySearch:  ` + amount + ' messages' + ' attempt 1' + ' Uniform', async () => {
      await messageLookupWithDB([2024, 8, 8, 2, 50, 0], 'testBenchIndexingUniform' + String(amount), 'Keseki', db, ws);
    });
    bench(`Hybrid:  ` + amount + ' messages' + ' attempt 1' + ' Uniform', async () => {
      await messageLookupWithDBHybrid(
        [2024, 8, 8, 2, 50, 0],
        'testBenchIndexingUniform' + String(amount),
        'Keseki',
        db,
        ws,
      );
    });
    bench(`BinarySearch:  ` + amount + ' messages' + ' attempt 2' + ' Uniform', async () => {
      await messageLookupWithDB([2024, 8, 8, 5, 20, 0], 'testBenchIndexingUniform' + String(amount), 'Keseki', db, ws);
    });
    bench(`Hybrid:  ` + amount + ' messages' + ' attempt 2' + ' Uniform', async () => {
      await messageLookupWithDBHybrid(
        [2024, 8, 8, 5, 20, 0],
        'testBenchIndexingUniform' + String(amount),
        'Keseki',
        db,
        ws,
      );
    });
    bench(`BinarySearch:  ` + amount + ' messages' + ' attempt 3' + ' Uniform', async () => {
      await messageLookupWithDB(
        [2024, 8, 25, 17, 25, 0],
        'testBenchIndexingUniform' + String(amount),
        'Keseki',
        db,
        ws,
      );
    });
    bench(`Hybrid:  ` + amount + ' messages' + ' attempt 3' + ' Uniform', async () => {
      await messageLookupWithDBHybrid(
        [2024, 8, 25, 17, 25, 0],
        'testBenchIndexingUniform' + String(amount),
        'Keseki',
        db,
        ws,
      );
    });
  }

  // Random
  for (const amount of amountMessages) {
    for (let i = 0; i < amount; i++) {
      const randomIncrement = Math.floor(Math.random() * maxRandomIncrement) + 1;
      const currentTime = new Date(initialTime.getTime() + randomIncrement * 60000); // Convert minutes to milliseconds
      const formattedTime = `${currentTime.toLocaleDateString()}, ${currentTime
        .getHours()
        .toString()
        .padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`;

      const message: Message = {
        M_id: String(i + 1),
        time: formattedTime,
        sender: 'Keseki',
        msg: 'HBD',
        channel: 'testBenchIndexingRandom' + String(amount),
      };

      await db.addMessage(message);
    }
    await db.storeAllMessages();
    await new Promise((r) => setTimeout(r, 50));
    bench(`BinarySearch:  ` + amount + ' messages' + ' attempt 1' + ' Random', async () => {
      await messageLookupWithDB([2024, 8, 8, 2, 50, 0], 'testBenchIndexingRandom' + String(amount), 'Keseki', db, ws);
    });
    bench(`Hybrid:  ` + amount + ' messages' + ' attempt 1' + ' Random', async () => {
      await messageLookupWithDBHybrid(
        [2024, 8, 8, 2, 50, 0],
        'testBenchIndexingRandom' + String(amount),
        'Keseki',
        db,
        ws,
      );
    });
    bench(`BinarySearch:  ` + amount + ' messages' + ' attempt 2' + ' Random', async () => {
      await messageLookupWithDB([2024, 8, 8, 5, 20, 0], 'testBenchIndexingRandom' + String(amount), 'Keseki', db, ws);
    });
    bench(`Hybrid:  ` + amount + ' messages' + ' attempt 2' + ' Random', async () => {
      await messageLookupWithDBHybrid(
        [2024, 8, 8, 5, 20, 0],
        'testBenchIndexingRandom' + String(amount),
        'Keseki',
        db,
        ws,
      );
    });
    bench(`BinarySearch:  ` + amount + ' messages' + ' attempt 3' + ' Random', async () => {
      await messageLookupWithDB([2024, 8, 25, 17, 25, 0], 'testBenchIndexingRandom' + String(amount), 'Keseki', db, ws);
    });
    bench(`Hybrid:  ` + amount + ' messages' + ' attempt 3' + ' Random', async () => {
      await messageLookupWithDBHybrid(
        [2024, 8, 25, 17, 25, 0],
        'testBenchIndexingRandom' + String(amount),
        'Keseki',
        db,
        ws,
      );
    });
  }
  // for (const amount of amountMessages) {
  //   await db.removeChannel('testBenchIndexingUniform' + String(amount));
  //   await db.removeChannel('testBenchIndexingRandom' + String(amount));
  // }
});
