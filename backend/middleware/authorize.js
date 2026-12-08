const httpError = require('../utils/httpError');

// authorize('agent') returns a middleware that only lets those roles through
function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return next(httpError(403, 'You do not have permission to do this'));
    }
    return next();
  };
}

module.exports = authorize;
