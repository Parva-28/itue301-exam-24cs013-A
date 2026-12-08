const jwt = require('jsonwebtoken');
const httpError = require('../utils/httpError');

function authGuard(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(httpError(401, 'Authentication token missing'));
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = { id: payload.id, role: payload.role };
    return next();
  } catch {
    return next(httpError(401, 'Invalid or expired token'));
  }
}

module.exports = authGuard;
