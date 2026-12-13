import path from 'node:path';
import dotenv from 'dotenv';

// Load server/.env (two folders up from this file). Values already set in the
// shell win, which lets the tests set their own JWT_SECRET.
dotenv.config({ path: path.join(import.meta.dirname, '../../.env'), quiet: true });

export const env = {
  port: Number(process.env.PORT) || 4000,
  mongodbUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
};

// The example value from .env.example. It is public on GitHub, so a server
// using it would let anyone create valid login tokens.
const PLACEHOLDER_PREFIX = 'replace-with';

// Called by server.js before starting. Returns a list of problems (empty if all is well).
// Takes the values as an argument so tests can check it without changing process.env.
export function findEnvProblems(values = env) {
  const problems = [];
  if (!values.mongodbUri) {
    problems.push('MONGODB_URI is missing.');
  }
  if (!values.jwtSecret || values.jwtSecret.length < 32) {
    problems.push('JWT_SECRET is missing or shorter than 32 characters.');
  } else if (values.jwtSecret.startsWith(PLACEHOLDER_PREFIX)) {
    problems.push('JWT_SECRET is still the example value. Replace it with your own random string.');
  }
  return problems;
}
