import { ZodError } from 'zod';
import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

function send(res, status, message, fields) {
  const error = { message };
  if (fields && Object.keys(fields).length > 0) error.fields = fields;
  res.status(status).json({ error });
}

// Zod issues -> { "shares.0.amountPaise": "message" }, first message per field.
function zodFields(zodError) {
  const fields = {};
  for (const issue of zodError.issues) {
    const key = issue.path.join('.') || 'form';
    if (!(key in fields)) fields[key] = issue.message;
  }
  return fields;
}

// Every error ends up here and leaves in the same JSON shape.
// Stack traces are logged on the server, never sent to the browser.
// Express knows this is an error handler because it has 4 arguments.
export function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return send(res, err.status, err.message, err.fields);
  }
  if (err instanceof ZodError) {
    return send(res, 400, 'Please check the highlighted fields', zodFields(err));
  }
  if (err.type === 'entity.parse.failed') {
    return send(res, 400, 'Invalid JSON');
  }
  if (err.type === 'entity.too.large') {
    return send(res, 413, 'Request is too large');
  }
  if (err instanceof mongoose.Error.CastError) {
    return send(res, 404, 'Not found');
  }
  if (err.code === 11000) {
    return send(res, 409, 'This email is already registered', { email: 'This email is already registered' });
  }

  console.error(err);
  return send(res, 500, 'Something went wrong. Please try again.');
}
