//@author Hanzhe Wang
//@date 2024-02-13

import { expect, describe, it } from 'vitest';
import { genSalt, hash, compare, genSaltSync, compareSync, hashSync } from 'bcrypt-ts';
import { passwordCompare, passwordHash } from './password-hash.mjs';

describe('passwordHash', () => {
  it('checks if paswords can be correctly salted and hashed using the bcrypt library', () => {
    const password1 = '123456';
    const password2 = 'commonPass';
    const salt1 = genSaltSync(10);
    const salt2 = genSaltSync(10);
    const truePassHash11 = hashSync(password1, salt1);
    const truePassHash12 = hashSync(password1, salt2);
    const truePassHash21 = hashSync(password2, salt1);
    const passHash1 = passwordHash(password1);
    const passHash2 = passwordHash(password2);

    expect(compareSync(password1, truePassHash11)).toEqual(true);
    expect(compareSync(password1, truePassHash12)).toEqual(true);
    expect(compareSync(password1, passHash1)).toEqual(true);
    expect(passwordCompare(password1, truePassHash11)).toEqual(true);
    expect(passwordCompare(password1, truePassHash12)).toEqual(true);
    expect(passwordCompare(password1, passHash1)).toEqual(true);
    expect(compareSync(password1, passHash2)).toEqual(false);
    expect(compareSync(password1, truePassHash21)).toEqual(false);
    expect(passwordCompare(password1, passHash2)).toEqual(false);
    expect(passwordCompare(password1, truePassHash21)).toEqual(false);

    expect(compareSync(password2, truePassHash21)).toEqual(true);
    expect(compareSync(password2, passHash2)).toEqual(true);
    expect(passwordCompare(password2, truePassHash21)).toEqual(true);
    expect(passwordCompare(password2, passHash2)).toEqual(true);
    expect(passwordCompare(password2, passHash1)).toEqual(false);
  });
});
