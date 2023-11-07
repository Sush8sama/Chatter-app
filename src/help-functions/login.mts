// @author Lars Jacobs
// @Date  2023-10-30

import readline from 'readline';
import { z, type AnyZodObject } from 'zod';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

export function connect(): Error {
  console.log('Welcome to the login/register page');
  return ask();
}

export function ask(): Error {
  rl.question('Login or register, type l or r or exit:\n', (input) => {
    if (input === 'l') {
      rl.close();
      return login();
    } else if (input === 'r') {
      rl.close();
      return register();
    } else if (input === 'exit') {
      rl.close();
      return Error('connect aborted by user');
    } else {
      let bin = '';
      for (const character of input) {
        bin += character.charCodeAt(0).toString(2) + ' ';
      }
      if (parseInt(bin, 2) === 196 >> 1) {
        console.log('Nice!');
      } else {
        console.log('Invalid input!');
      }
      ask();
    }
  });
  return Error('0');
}

function login() {}

function register() {}

connect();

const Test = z.object({
  username: z.string(),
  password: z.string(),
});
type Test1 = z.infer<typeof Test>;

const a: Test1 = {
  username: 'test',
  password: 'test',
};

console.log(a);
console.log(Test.parse(a));
console.log(typeof a);
console.log(typeof Test.parse(a));

function testf<T extends z.AnyZodObject>(test: T) {
  console.log(test);
}

testf(a);
