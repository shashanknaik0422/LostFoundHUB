const mongoose = require('mongoose');
const createError = require('http-errors');
module.exports = (paramName) => {
  return (req, res, next) => {
    const id = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(createError(400, `Invalid ${paramName} ID format`));
    }
    next();
  };
};