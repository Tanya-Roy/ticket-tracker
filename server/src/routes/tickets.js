import { Router } from 'express';
import mongoose from 'mongoose';
import { Ticket, STATUSES } from '../models/ticket.js';

const router = Router();

const badStatus = { message: `Status must be one of: ${STATUSES.join(', ')}` };
const notFound = { message: 'Ticket not found' };

router.post('/', async (req, res) => {
  const { title, description } = req.body ?? {};

  if (title != null && typeof title !== 'string') {
    return res.status(400).json({ message: 'Title must be text' });
  }
  if (description != null && typeof description !== 'string') {
    return res.status(400).json({ message: 'Description must be text' });
  }

  try {
    const ticket = await Ticket.create({ title, description });
    res.status(201).json(ticket);
  } catch (err) {
    if (err instanceof mongoose.Error.ValidationError) {
      const message = Object.values(err.errors)
        .map((e) => e.message)
        .join('. ');
      return res.status(400).json({ message });
    }
    throw err;
  }
});

router.get('/', async (req, res) => {
  const { status } = req.query;

  if (status !== undefined && !STATUSES.includes(status)) {
    return res.status(400).json(badStatus);
  }

  const tickets = await Ticket.find(status ? { status } : {}).sort({ createdAt: -1 });
  res.json(tickets);
});

router.patch('/:id/status', async (req, res) => {
  const status = req.body?.status;

  if (!STATUSES.includes(status)) {
    return res.status(400).json(badStatus);
  }
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json(notFound);
  }

  const ticket = await Ticket.findByIdAndUpdate(
    req.params.id,
    { status },
    { returnDocument: 'after', runValidators: true }
  );
  if (!ticket) {
    return res.status(404).json(notFound);
  }
  res.json(ticket);
});

export default router;
