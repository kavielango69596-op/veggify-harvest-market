/** Parses req.body with a zod schema (coercing + stripping unknown keys). */
export const validate = (schema) => (req, _res, next) => {
  req.body = schema.parse(req.body ?? {});
  next();
};
