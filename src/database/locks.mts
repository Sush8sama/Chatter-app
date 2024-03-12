//@authors Abtin Mojarad
//@date 12/03/2024

// This class has as purpose so that multiple functions wouldn't modify the same file at once creating race conditions
export class Locks {
  // Boolean indicating if file is locked
  isLocked: boolean;
  // Path to the file that needs to be locked
  lockedFilePath: string;
  // Datastructure containing all different locks
  static locksMap = new Map<string, Locks>();

  constructor(isLocked: boolean, lockedFilePath: string) {
    this.isLocked = isLocked;
    this.lockedFilePath = lockedFilePath;
  }

  // Acquiring the lock for a file
  static async getLock(lockedFilePath: string): Promise<Locks> {
    let lock = Locks.locksMap.get(lockedFilePath);
    // If path is not in locksMap => create new lock and add it to locksMap
    if (!lock) {
      lock = new Locks(true, lockedFilePath);
      this.locksMap.set(lockedFilePath, lock);
      lock.isLocked = true;
      console.log('Lock acquired');
    } else {
      // If path is in locksMap and the lock is being used => wait until the lock is released and acquire the lock
      while (lock.isLocked) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      lock.isLocked = true;
      console.log('Lock acquired');
    }
    return lock;
  }

  // async awaitLock() {
  //   await new Promise((resolve) => setTimeout(resolve, 50));
  //   if (this.isLocked) {
  //     await this.awaitLock();
  //   }
  // }

  releaseLock() {
    this.isLocked = false;
    console.log('Lock released');
  }
}
