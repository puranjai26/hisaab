import mongoose from 'mongoose';

export const MAX_MEMBERS = 20;

// Members are only names. Each one gets its own _id, which expenses point to.
const memberSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 40 },
});

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    members: {
      type: [memberSchema],
      validate: {
        validator: (members) => members.length >= 1 && members.length <= MAX_MEMBERS,
        message: `A group needs 1 to ${MAX_MEMBERS} members`,
      },
    },
  },
  { timestamps: true },
);

export const Group = mongoose.model('Group', groupSchema);
