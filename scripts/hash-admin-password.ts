import bcrypt from 'bcryptjs';
import { stdin, stdout } from 'node:process';

if (!stdin.isTTY || !stdout.isTTY) {
  throw new Error('Run this command in an interactive terminal to enter the password privately.');
}

stdout.write('Enter admin password: ');
stdin.setRawMode(true);
stdin.resume();

let password = '';

stdin.on('data', async (chunk: Buffer) => {
  for (const character of chunk.toString('utf8')) {
    if (character === '\u0003') {
      stdin.setRawMode(false);
      stdout.write('\nCancelled.\n');
      process.exit(1);
    }
    if (character === '\r' || character === '\n') {
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
      if (password.length < 12) {
        throw new Error('Use an admin password with at least 12 characters.');
      }
      stdout.write(`${await bcrypt.hash(password, 12)}\n`);
      return;
    }
    if (character === '\u007f' || character === '\b') {
      password = password.slice(0, -1);
      continue;
    }
    if (character >= ' ') {
      password += character;
      stdout.write('*');
    }
  }
});
