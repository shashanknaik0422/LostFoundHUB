const express = require('express');
const router = express.Router();
const { register, login, logout } = require('../controllers/authController');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const sanitize = require('sanitize-html');
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 20, 
  message: 'Too many requests from this IP, please try again later',
  skipSuccessfulRequests: true 
});
const sanitizeInput = (req, res, next) => {
  if (req.body) {
    for (const [key, value] of Object.entries(req.body)) {
      if (typeof value === 'string') {
        req.body[key] = sanitize(value, {
          allowedTags: [],
          allowedAttributes: {}
        }).trim();
      }
    }
  }
  next();
};
router.post(
  '/register',
  [
    sanitizeInput,
    body('username').notEmpty().withMessage('Username is required'),
    body('email').notEmpty().withMessage('Email is required'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters')
  ],
  authLimiter,
  register
);
router.post(
  '/login',
  [
    sanitizeInput,
    body('email').notEmpty().withMessage('Email is required'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  authLimiter,
  login
);
router.post(
  '/logout',
  [
    body('refreshToken').notEmpty().withMessage('Refresh token is required'),
    sanitizeInput
  ],
  logout
);
module.exports = router;