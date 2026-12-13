// Checks req.body with a Zod schema. On success req.body holds only the
// checked data (unknown fields removed). On failure the ZodError goes to
// the error handler, which turns it into a 400.
export function validate(schema) {
  return (req, res, next) => {
    req.body = schema.parse(req.body ?? {});
    next();
  };
}
