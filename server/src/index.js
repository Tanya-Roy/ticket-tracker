import 'dotenv/config';
import express from 'express';
import { connectDb } from './db.js';

const app = express();
app.use(express.json());

const port = process.env.PORT || 3000;

try {
  await connectDb();
  app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });
} catch (err) {
  console.error(`Could not start: ${err.message}`);
  process.exit(1);
}
