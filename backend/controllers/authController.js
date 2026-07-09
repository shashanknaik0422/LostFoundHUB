const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');
const crypto = require('crypto');
const generateTokens = (userId) => {
  const accessToken = jwt.sign(
    { id: userId },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m' }
  );

  const refreshToken = jwt.sign(
    { id: userId },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );

  return { accessToken, refreshToken };
};
module.exports = {
  register: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          status: 'error',
          errors: errors.array(),
          message: 'Validation failed'
        });
      }
      const { username, email, password } = req.body;
      if (await User.findOne({ email })) {
        return res.status(409).json({
          status: 'error',
          message: 'Email already in use'
        });
      }
      const user = await User.create({
        username,
        email,
        password,
        isVerified: true,
        isActive: true
      });
      const { accessToken, refreshToken } = generateTokens(user._id);
      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000 
      });
      user.password = undefined;
      res.status(201).json({
        status: 'success',
        token: accessToken,
        userId: user._id,
        data: { user }
      });
    } catch (err) {
      console.error('Registration error:', err);
      res.status(500).json({
        status: 'error',
        message: 'Registration failed. Please try again.'
      });
    }
  },
  login: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          status: 'error',
          errors: errors.array()
        });
      }
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({
          status: 'error',
          message: 'Please provide email and password'
        });
      }
      const user = await User.findOne({ email }).select('+password');
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({
          status: 'error',
          message: 'Incorrect email or password'
        });
      }
      const { accessToken, refreshToken } = generateTokens(user._id);
      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000 
      });
      user.password = undefined;
      res.status(200).json({
        status: 'success',
        token: accessToken,
        userId: user._id,
        data: { user }
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({
        status: 'error',
        message: 'Login failed. Please try again.'
      });
    }
  },
  logout: (req, res) => {
    res.cookie('refreshToken', '', {
      httpOnly: true,
      expires: new Date(0),
      secure: process.env.NODE_ENV === 'production'
    });
    res.status(200).json({
      status: 'success',
      message: 'Logged out successfully'
    });
  },
  refreshToken: async (req, res) => {
    try {
      const refreshToken = req.cookies.refreshToken;
      if (!refreshToken) {
        return res.status(401).json({ status: 'error', message: 'No refresh token provided' });
      }
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) {
        return res.status(401).json({ status: 'error', message: 'User no longer exists' });
      }
      const newAccessToken = jwt.sign(
        { id: user._id },
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m' }
      );
      res.status(200).json({ status: 'success', token: newAccessToken });
    } catch (err) {
      console.error('Refresh token error:', err);
      res.status(401).json({ status: 'error', message: 'Invalid refresh token' });
    }
  },
  protect: async (req, res, next) => {
    try {
      let token;
      if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
      } else if (req.cookies.accessToken) {
        token = req.cookies.accessToken;
      }
      if (!token) {
        return res.status(401).json({ status: 'error', message: 'You are not logged in' });
      }
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) {
        return res.status(401).json({ status: 'error', message: 'User no longer exists' });
      }
      req.user = user;
      next();
    } catch (err) {
      console.error('Protect middleware error:', err);
      res.status(401).json({ status: 'error', message: 'Invalid token' });
    }
  },
  restrictTo: (...roles) => {
    return (req, res, next) => {
      if (!roles.includes(req.user.role)) {
        return res.status(403).json({ status: 'error', message: 'You do not have permission' });
      }
      next();
    };
  }
};