import express from 'express';
import ticketsRouter from './routes/tickets.js';

const app = express();

app.use(express.json());
app.use('/tickets', ticketsRouter);

app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body must be valid JSON' });
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
});

export default app;
