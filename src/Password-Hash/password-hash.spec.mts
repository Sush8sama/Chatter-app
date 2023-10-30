//@author Hanzhe Wang
//@author 2023-10-30

import { passwordHash } from './password-hash.mjs';
import { expect, describe, it, vi } from 'vitest';

describe('Passwordhash', () => {
  it('check if this function works on a given example', () => {
    const password1 = 'abc'; // 97 98 99
    const password2 = 'abcABC123'; // 97 98 99 65 66 67 49 50 51
    const hashedpassword1 = 1711874;
    const hashedpassword2 = 59724094;

    console.log(passwordHash(password2));
    expect(passwordHash(password1)).equal(hashedpassword1);
    expect(passwordHash(password2)).equal(hashedpassword2);
  });
});
