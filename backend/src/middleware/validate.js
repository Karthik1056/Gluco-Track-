import { unprocessable } from '../utils/errors.js';

export function validate(schemas) {
  return (req, _res, next) => {
    req.validated = req.validated ?? {};

    for (const part of ['params', 'query', 'body']) {
      const schema = schemas[part];
      if (!schema) continue;

      const parsed = schema.safeParse(req[part]);
      if (!parsed.success) {
        const details = parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || part,
          message: issue.message,
          code: issue.code,
        }));
        const firstMessage = details[0]?.message || 'Validation failed.';
        return next(unprocessable(firstMessage, 'VALIDATION_ERROR', details));
      }

      req.validated[part] = parsed.data;
    }

    return next();
  };
}
