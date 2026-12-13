import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

// The token holds only the user id (in `sub`) and lasts 7 days.
function createToken(userId) {
  return jwt.sign({}, env.jwtSecret, { subject: String(userId), expiresIn: '7d', algorithm: 'HS256' });
}

// Never send passwordHash back.
function publicUser(user) {
  return { _id: user._id, name: user.name, email: user.email };
}

export async function register(req, res) {
  const { name, email, password } = req.body;
  const passwordHash = await bcrypt.hash(password, 10);
  // A repeated email fails the unique index (code 11000), which the error handler turns into 409.
  const user = await User.create({ name, email, passwordHash });
  res.status(201).json({ token: createToken(user._id), user: publicUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  // Same message for a wrong email and a wrong password, so nobody can
  // find out which emails are registered.
  const passwordOk = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!passwordOk) {
    throw new ApiError(401, 'Email or password is incorrect');
  }

  res.json({ token: createToken(user._id), user: publicUser(user) });
}

export async function me(req, res) {
  const user = await User.findById(req.userId);
  if (!user) {
    throw new ApiError(401, 'Please log in again');
  }
  res.json({ user: publicUser(user) });
}
