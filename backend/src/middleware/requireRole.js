import { forbidden, unauthorized } from '../utils/errors.js';

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(unauthorized());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(forbidden('You do not have permission to access this resource.'));
    }
    return next();
  };
}
