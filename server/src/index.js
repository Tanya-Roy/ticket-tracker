import 'dotenv/config';
import app from './app.js';
import { connectDb } from './db.js';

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
