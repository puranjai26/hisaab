import mongoose from 'mongoose';

export const CATEGORIES = ['Rent', 'Groceries', 'Food', 'Utilities', 'Travel', 'Other'];
export const MAX_AMOUNT_PAISE = 100000000; // ₹10,00,000

const shareSchema = new mongoose.Schema(
  {
    member: { type: mongoose.Schema.Types.ObjectId, required: true },
    amountPaise: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const expenseSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
    description: { type: String, required: true, trim: true, maxlength: 100 },
    amountPaise: { type: Number, required: true, min: 1, max: MAX_AMOUNT_PAISE },
    category: { type: String, required: true, enum: CATEGORIES },
    paidBy: { type: mongoose.Schema.Types.ObjectId, required: true },
    splitType: { type: String, required: true, enum: ['equal', 'exact'] },
    shares: { type: [shareSchema], required: true },
    date: { type: Date, required: true },
  },
  { timestamps: true },
);

expenseSchema.index({ group: 1, date: -1 });

export const Expense = mongoose.model('Expense', expenseSchema);
