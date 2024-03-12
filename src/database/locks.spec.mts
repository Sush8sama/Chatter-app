// @authors Abtin Mojarad
// @date 13/03/2024

import { expect, describe, it } from 'vitest';
import { Locks } from './locks.mjs';

describe('Checks whether files are correctly locked', () => {
  const pathTest1 = './database-files/database-test/database-locks-test/database-locks-test1.json';
  it('acquires a lock', async () => {
    const lockInstance = await Locks.getLock(pathTest1);
    expect(lockInstance.isLocked).toBe(true);
    lockInstance.releaseLock();
    expect(lockInstance.isLocked).toBe(false);

    const lockInstance2 = await Locks.getLock(pathTest1);
    expect(lockInstance2.isLocked).toBe(true);
    expect(lockInstance2.lockedFilePath).toEqual(pathTest1);

    expect(lockInstance).toEqual(lockInstance2);
    expect(lockInstance2.isLocked).toBe(true);
  });
});
