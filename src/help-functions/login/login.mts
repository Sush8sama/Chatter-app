// @author Lars Jacobs
// @Date  2023-11-22

import readline from 'readline/promises';
import { sendData } from '../type-parsing/data-parser.mjs';
import type { WebSocket } from 'ws';
import { Login, Register, Salt } from '../type-parsing/protocol-types.mjs';
import { validate } from 'email-validator';
import { fastHash, fastHashSalt } from '../../password-hash/fast-password-hash.mjs';

// security note: fasthash salt is visible in the client, but this is still more secure then using fasthash without salt
// fasthash serves as additional security measure againt MITM attacks, slowhashing is done on the server

export async function connect(ws: WebSocket): Promise<Error | void> {
  console.log('\n\x1b[1m%s\x1b[0m', 'Welcome to the team 07 chatapp!');
  return await ask(ws);
}

async function ask(ws: WebSocket): Promise<Error | void> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const input = await rl.question('Do you want to login, register or exit?: ');
  if (input === 'login' || input === 'l') {
    const username = await rl.question('\nUsername (email): ');
    const salt = getSalt(username, ws); //continues the login process
    rl.close();
  } else if (input === 'register' || input === 'r') {
    const accepted = await rl.question(
      '\nFor correct functioning of our application, we store some of your data, including your email adress. Do you agree? (y/n): ',
    );
    if (accepted !== 'y') {
      console.log('Registration aborted.');
      rl.close();
      return await ask(ws);
    }
    rl.close();
    const username: string = await askEmail();
    if (username === '') {
      console.log('');
      return await ask(ws);
    }
    const rlnick = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    let nickname = await rlnick.question('Nickname:\n');
    while (nickname.length > 20 || nickname === '') {
      if (nickname.length > 20) {
        console.log(`Invalid nickname. Nickname can be at most 20 characters long.`);
      }
      if (nickname === '') {
        console.log(`No nickname chosen.`);
      }
      nickname = await rlnick.question('Nickname:\n');
    }
    rlnick.close();
    const password = await askPassword();
    if (password === '') {
      console.log('');
      return await ask(ws);
    }
    const hashSalt = fastHashSalt(password);
    let hashPass;
    let salt;
    if (hashSalt && hashSalt[0] && hashSalt[1]) {
      hashPass = hashSalt[0];
      salt = hashSalt[1];
    } else {
      console.log('Unexpected error, please try again.');
      return await ask(ws);
    }
    const register: Register = {
      username: username,
      password: hashPass,
      nickname: nickname,
      salt: salt,
    };
    sendData(JSON.stringify(register), 'Register', ws);
  } else if (input === 'exit') {
    rl.close();
    ws.close();
    return Error('connect aborted by user');
  } else {
    let sum = 0;
    for (const character of input) sum += parseInt(character.charCodeAt(0).toString(2), 2);
    if (sum === 633) console.log('Nice!');
    else {
      console.log('Invalid input!');
    }
    rl.close();
    return await ask(ws);
  }
}

async function askEmail(): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const email = await rl.question('Please input your email, press enter to abort: ');
  if (email === '') {
    rl.close();
    return email;
  }
  if (!validate(email)) {
    console.log('Invalid email!');
    rl.close();
    return await askEmail();
  }
  rl.close();
  return email;
}

async function askPassword(): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const password = await rl.question('Please input your password, press enter to abort: ');
  if (password === '') {
    rl.close();
    return password;
  }
  const repeat = await rl.question('Repeat password: ');
  if (repeat !== '' && password !== repeat) {
    console.log('Passwords do not match!');
    rl.close();
    return await askPassword();
  }
  rl.close();
  return repeat;
}

function getSalt(username: string, ws: WebSocket) {
  const s: Salt = {
    username: username,
  };
  sendData(JSON.stringify(s), 'Salt', ws);
}

export async function continueLogin(username: string, salt: string, ws: WebSocket) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const password = await rl.question('Password: ');
  const hash = fastHash(password.concat(salt));
  const login: Login = {
    username: username,
    password: hash,
  };
  rl.close();
  sendData(JSON.stringify(login), 'Login', ws);
}
