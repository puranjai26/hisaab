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

// Called by server.js before starting. Returns a list of problems (empty if all is well).
export function findEnvProblems() {
  const problems = [];
  if (!env.mongodbUri) {
    problems.push('MONGODB_URI is missing.');
  }
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    problems.push('JWT_SECRET is missing or shorter than 32 characters.');
  }
  return problems;
}
