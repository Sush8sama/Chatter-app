import { describe, bench } from 'vitest';
import type { Message } from './interfaces.mjs';
import { messageLookupWithDB, messageLookupWithDBHybrid } from '../message-lookup/message-lookup.mjs';
import { Query } from './queries.mjs';
import { MockIWebSocket } from '../protocol/__mock__/ws-mock.mjs';

describe('message lookup bench', async () => {
  const db = new Query(
    'database-files/database-test/index-bench-test/test1.json',
    './database-files/database-test/index-bench-test/messages',
    '',
  );

  // Initial time
  const initialTime = new Date('08/08/2024 02:35');
  const minuteInMillis = 60000; // 1 minute in milliseconds
  const amount = 1000;

  // Create channels CORRECT

  db.addChannel({
    name: 'testBenchIndexingUniform' + String(amount),
    id: 'testBenchIndexingUniform' + String(amount),
    users: [],
    messages: [],
    files: [],
  });

  db.addChannel({
    name: 'testBenchIndexingNonUniform' + String(amount),
    id: 'testBenchIndexingNonUniform' + String(amount),
    users: [],
    messages: [],
    files: [],
  });

  await db.saveUsersAndChannels();

  const ws: MockIWebSocket = new MockIWebSocket('https://test');

  // Uniform
  const testName2 = 'testBenchIndexingUniform' + String(amount);

  //Create Messages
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
      channel: testName2,
    };

    await db.addMessage(message);
  }
  await db.storeMessages(testName2, 0);

  // Non-Uniform
  const testName = 'testBenchIndexingNonUniform' + String(amount);

  //Create Messages
  for (let i = 0; i < amount; i++) {
    const currentTime = new Date(initialTime.getTime() + i * i * 60000); // Convert minutes to milliseconds
    const formattedTime = `${currentTime.toLocaleDateString()}, ${currentTime
      .getHours()
      .toString()
      .padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`;

    const message: Message = {
      M_id: String(i + 1),
      time: formattedTime,
      sender: 'Keseki',
      msg: 'HBD',
      channel: testName,
    };

    await db.addMessage(message);
  }
  await db.storeMessages(testName, 0);

  //BENCH

  //Bench Uniform
  await new Promise((r) => setTimeout(r, 50));
  bench(`BinarySearch:  ` + amount + ' messages' + ' attempt 1' + ' Uniform', async () => {
    await messageLookupWithDB([2024, 8, 8, 2, 50, 0], testName2, 'Keseki', db, ws);
  });

  await new Promise((r) => setTimeout(r, 50));
  bench(`Hybrid:  ` + amount + ' messages' + ' attempt 1' + ' Uniform', async () => {
    await messageLookupWithDBHybrid([2024, 8, 8, 2, 50, 0], testName2, 'Keseki', db, ws);
  });

  await new Promise((r) => setTimeout(r, 50));
  bench(`BinarySearch:  ` + amount + ' messages' + ' attempt 2' + ' Uniform', async () => {
    await messageLookupWithDB([2024, 8, 8, 5, 20, 0], testName2, 'Keseki', db, ws);
  });

  await new Promise((r) => setTimeout(r, 50));
  bench(`Hybrid:  ` + amount + ' messages' + ' attempt 2' + ' Uniform', async () => {
    await messageLookupWithDBHybrid([2024, 8, 8, 5, 20, 0], testName2, 'Keseki', db, ws);
  });

  //Bench Non-Uniform
  await new Promise((r) => setTimeout(r, 50));
  bench(`BinarySearch:  ` + amount + ' messages' + ' attempt 1' + ' Non-Uniform', async () => {
    await messageLookupWithDB([2024, 8, 8, 2, 50, 0], testName, 'Keseki', db, ws);
  });

  await new Promise((r) => setTimeout(r, 50));
  bench(`Hybrid:  ` + amount + ' messages' + ' attempt 1' + ' Non-Uniform', async () => {
    await messageLookupWithDBHybrid([2024, 8, 8, 2, 50, 0], testName, 'Keseki', db, ws);
  });

  await new Promise((r) => setTimeout(r, 50));
  bench(`BinarySearch:  ` + amount + ' messages' + ' attempt 2' + ' Non-Uniform', async () => {
    await messageLookupWithDB([2024, 8, 8, 5, 20, 0], testName, 'Keseki', db, ws);
  });

  await new Promise((r) => setTimeout(r, 50));
  bench(`Hybrid:  ` + amount + ' messages' + ' attempt 2' + ' Non-Uniform', async () => {
    await messageLookupWithDBHybrid([2024, 8, 8, 5, 20, 0], testName, 'Keseki', db, ws);
  });

  // await db.removeChannel('testBenchIndexingUniform' + String(amount));
  // await db.removeChannel('testBenchIndexingNonUniform' + String(amount));
});
