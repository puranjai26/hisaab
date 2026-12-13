// An error we expect and want to show to the user, such as "Group not found".
// The error handler sends `status`, `message` and `fields` as JSON.
export class ApiError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields; // optional, e.g. { amountPaise: 'Must be more than 0' }
  }
}
