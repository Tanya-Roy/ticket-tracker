import mongoose from 'mongoose';

export const STATUSES = ['open', 'in_progress', 'done'];

const ticketSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [80, 'Title must be at most 80 characters'],
    },
    description: { type: String, trim: true },
    status: { type: String, enum: STATUSES, default: 'open' },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

export const Ticket = mongoose.model('Ticket', ticketSchema);
