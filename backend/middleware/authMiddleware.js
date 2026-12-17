// middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Authenticate identity.
 * Accepts a JWT from:
 *   - `Authorization: Bearer <token>` header (SPA / API clients)
 *   - `token` httpOnly cookie (Google OAuth flow + defence-in-depth)
 */
exports.protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretkey');

    const currentUser = await User.findById(decoded.id).select('-password');
    if (!currentUser) {
      return res.status(401).json({ message: 'User belonging to this token no longer exists' });
    }

    if (
      currentUser.passwordChangedAt &&
      decoded.iat < Math.floor(currentUser.passwordChangedAt.getTime() / 1000)
    ) {
      return res.status(401).json({ message: 'Please sign in again to continue.' });
    }

    if (!currentUser.isActive) {
      return res.status(403).json({ message: 'Account is disabled' });
    }

    req.user = currentUser;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Token is invalid or expired' });
  }
};

/**
 * Authorize by role — variadic.
 * Usage: router.get('/x', protect, authorize('admin'));
 *        router.get('/y', protect, authorize('vendor', 'admin'));
 */
exports.authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: Role '${req.user ? req.user.role : 'Guest'}' lacks access permission`,
      });
    }
    next();
  };
};