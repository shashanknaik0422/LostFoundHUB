const express = require('express');
const router = express.Router();
const Item = require('../models/item');
const Chat = require('../models/chat'); // <-- 1. Import the Chat model
const { protect, authorize } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const mongoose = require('mongoose');
const sanitizeHtml = require('sanitize-html');
const createError = require('http-errors');
async function checkMatches(newItem) {
  try {
    const matchType = newItem.type === 'found' ? 'lost' : 'found';
    const potentialMatches = await Item.find({
      type: matchType,
      status: 'open',
      category: newItem.category,
      location: { $regex: new RegExp(newItem.location, 'i') },
      user: { $ne: newItem.user }
    });
    if (potentialMatches.length > 0) {
      const matchItem = potentialMatches[0];
      await Item.findByIdAndUpdate(newItem._id, { 
        matchedWith: matchItem._id, 
        matched: true 
      });
      await Item.findByIdAndUpdate(matchItem._id, { 
        matchedWith: newItem._id, 
        matched: true
      });
      await Chat.create({
        participants: [newItem.user, matchItem.user],
        messages: [],
        lostItem: newItem.type === 'lost' ? newItem._id : matchItem._id,
        foundItem: newItem.type === 'found' ? newItem._id : matchItem._id,
      });
      console.log(`Match found and chat created for item ${newItem._id} and ${matchItem._id}`);
    }
  } catch (err) {
    console.error('Error during background matching process:', err);
  }
}
const itemValidationRules = [
  body('title', 'Title must be between 2-100 characters').trim().isLength({ min: 2, max: 100 }).escape(),
  body('description', 'Description must be between 10-1000 characters').trim().isLength({ min: 10, max: 1000 }),
  body('category', 'Category is required').trim().notEmpty().escape(),
  body('location', 'Location must be between 3-100 characters').trim().isLength({ min: 3, max: 100 }).escape(),
  body('date', 'A valid date is required').notEmpty(),
  body('type', 'Type must be either "lost" or "found"').isIn(['lost', 'found']),
  body('imageUrl', 'Invalid image URL').optional().isURL(),
];
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};
router.post('/', protect, itemValidationRules, validate, async (req, res, next) => {
    try {
      const { title, description, category, location, date, type, imageUrl } = req.body;

      const newItem = new Item({
        title, description, category, location, date, type,
        image: imageUrl || '',
        user: req.user.id,
        status: 'open',
      });
      await newItem.save();
      checkMatches(newItem).catch(err => console.error("Async matching failed:", err));
      const populatedItem = await Item.populate(newItem, {
        path: 'user',
        select: 'username email'
      });
      res.status(201).json({
        success: true,
        item: populatedItem
      });

    } catch (err) {
      console.error('--- ITEM CREATION FAILED ---', err);
      next(createError(500, 'Item creation failed due to a server-side error.'));
    }
  }
);
router.get('/my-items', protect, async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query; 
    const filter = { user: req.user.id };
    if (status) filter.status = status;
    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { createdAt: -1 },
      populate: [
        { path: 'user', select: 'username email' },
        { path: 'matchedWith', select: 'title image user' }
      ]
    };
    const result = await Item.paginate(filter, options);
    res.json({
      success: true,
      items: result.docs,
      pagination: {
        currentPage: result.page, totalPages: result.totalPages,
        totalItems: result.totalDocs, limit: result.limit
      }
    });
  } catch (err) {
    next(createError(500, 'Failed to fetch items'));
  }
});
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return next(createError(400, 'Invalid item ID'));
    const item = await Item.findById(req.params.id).populate('user', 'username email').populate('matchedWith', 'title image user');
    if (!item) return next(createError(404, 'Item not found'));
    res.json({ success: true, item });
  } catch (err) {
    next(createError(500, 'Failed to fetch item'));
  }
});
router.put('/:id', protect, itemValidationRules, validate, async (req, res, next) => {
    try {
      const item = await Item.findOne({ _id: req.params.id, user: req.user.id });
      if (!item) return next(createError(404, 'Item not found or not owned by user'));
      
      Object.assign(item, req.body);
      await item.save();

      res.json({ success: true, item });
    } catch (err) {
      next(createError(500, 'Item update failed'));
    }
  }
);
router.delete('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const item = await Item.findByIdAndDelete(req.params.id);
    if (!item) return next(createError(404, 'Item not found'));
    res.json({ success: true });
  } catch (err) {
    next(createError(500, 'Item deletion failed'));
  }
});
module.exports = router;