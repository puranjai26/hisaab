import mongoose from 'mongoose';
import { MAX_AMOUNT_PAISE } from './Expense.js';

// A recorded payment: `from` paid `to` to clear a debt.
const settlementSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
    from: { type: mongoose.Schema.Types.ObjectId, required: true },
    to: { type: mongoose.Schema.Types.ObjectId, required: true },
    amountPaise: { type: Number, required: true, min: 1, max: MAX_AMOUNT_PAISE },
    date: { type: Date, required: true },
  },
  { timestamps: true },
);

settlementSchema.index({ group: 1, date: -1 });

export const Settlement = mongoose.model('Settlement', settlementSchema);
