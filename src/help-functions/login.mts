// @author Lars Jacobs
// @Date  2023-10-30

import readline from 'readline/promises';
import { sendData } from './type-parsing/data-parser.mjs';
import type { WebSocket } from 'ws';
import { Login, Register } from './type-parsing/protocol-types.mjs';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

export async function connect(ws: WebSocket): Promise<Error | void> {
  console.log('Welcome to the login/register page');
  return await ask(ws);
}

async function ask(ws: WebSocket): Promise<Error | void> {
  const input = await rl.question('Login or register (l/r/exit)');
  if (input === 'l') {
    const username = await rl.question('Username:');
    const password = await rl.question('Password:');
    const login: Login = {
      username: username,
      password: password,
    };
    rl.close();
    // loginRequest(login, ws);
  } else if (input === 'r') {
    const username = await rl.question('Username:\n');
    const password = await askPassword();
    if (password === '') {
      await ask(ws);
    }
    let nickname = '';
    if ((await rl.question('Do you want a nickname? (y/n):\n')) === 'y') {
      nickname = await rl.question('Nickname:\n');
    }
    let register: Register;
    if (nickname === '') {
      register = {
        username: username,
        password: password,
      };
    } else {
      register = {
        username: username,
        password: password,
        nickname: nickname,
      };
    }
    rl.close();
    registerRequest(register, ws);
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
    await ask(ws);
  }
}

async function askPassword(): Promise<string> {
  const password = await rl.question('Please input your password, press enter without input to abort::\n');
  if (password === '') {
    return password;
  }
  const repeat = await rl.question('Repeat password:\n');
  if (password !== '' && password !== repeat) {
    console.log('Passwords do not match!');
    await askPassword();
  }
  return password;
}

function loginRequest(login: Login, ws: WebSocket) {
  sendData(JSON.stringify(Login), 'Login', ws);
}

function registerRequest(register: Register, ws: WebSocket) {
  sendData(JSON.stringify(Register), 'Register', ws);
}
