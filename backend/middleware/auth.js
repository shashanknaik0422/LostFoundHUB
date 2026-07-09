const jwt = require('jsonwebtoken');
const User = require('../models/User');
const createError = require('http-errors');
const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies?.token) {
    token = req.cookies.token;
  }
  if (!token) {
    return next(createError(401, 'Not authorized. No token provided.'));
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    const user = await User.findOne({
      _id: decoded.id,
      isActive: true 
    }).select('-password');

    if (!user) {
      return next(createError(401, 'User not found or account inactive'));
    }
    req.user = user;
    next();
  } catch (err) {
    let message = 'Not authorized. Token verification failed.';
    if (err.name === 'TokenExpiredError') message = 'Session expired. Please login again.';
    if (err.name === 'JsonWebTokenError') message = 'Invalid token. Please login again.';
    next(createError(401, message));
  }
};
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(createError(403, 
        `User role ${req.user.role} is not authorized to access this route`));
    }
    next();
  };
};
module.exports = {
  protect,
  authorize
};