import { env, findEnvProblems } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

const problems = findEnvProblems();
if (problems.length > 0) {
  console.error('Cannot start the server:');
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error('Copy server/.env.example to server/.env and fill in the values.');
  process.exit(1);
}

try {
  await connectDB(env.mongodbUri);
} catch (error) {
  console.error('Could not connect to MongoDB:', error.message);
  process.exit(1);
}

const app = createApp();
app.listen(env.port, () => {
  console.log(`Server listening on http://localhost:${env.port}`);
});
