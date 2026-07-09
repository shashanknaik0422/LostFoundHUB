const Item = require('../models/item');
const Chat = require('../models/chat');
const { cloudinary } = require('../config/cloudinary');
const getItems = async (req, res) => {
  try {
    if (!req.user?._id) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    const items = await Item.find({ user: req.user._id })
      .populate('user', 'username')
      .populate('matchedWith', 'title image');
      
    res.json(items);
  } catch (err) {
    console.error('Error in getItems:', err);
    res.status(500).json({ 
      message: 'Error fetching items',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};
async function checkMatches(newItem) {
  try {
    const matchType = newItem.type === 'found' ? 'lost' : 'found';
    const potentialMatches = await Item.find({
      type: matchType,
      $or: [
        { category: newItem.category },
        { location: { $regex: new RegExp(newItem.location, 'i') } }
      ],
      status: 'open',
      matchedWith: { $exists: false },
      user: { $ne: newItem.user }
    }).populate('user', 'email username');

    for (const matchItem of potentialMatches) {
      const existingChat = await Chat.findOne({
        participants: { $all: [newItem.user, matchItem.user] },
        $or: [
          { lostItem: newItem._id, foundItem: matchItem._id },
          { lostItem: matchItem._id, foundItem: newItem._id }
        ]
      });
      if (!existingChat) {
        const session = await Item.startSession();
        session.startTransaction();
        try {
          await Promise.all([
            Item.findByIdAndUpdate(
              matchItem._id, 
              { 
                status: 'potential_match',
                matchedWith: newItem._id 
              },
              { session }
            ),
            Item.findByIdAndUpdate(
              newItem._id,
              {
                status: 'potential_match',
                matchedWith: matchItem._id
              },
              { session }
            ),
            Chat.create([{
              lostItem: newItem.type === 'lost' ? newItem._id : matchItem._id,
              foundItem: newItem.type === 'found' ? newItem._id : matchItem._id,
              participants: [newItem.user, matchItem.user],
              messages: []
            }], { session })
          ]);
          await session.commitTransaction();
        } catch (err) {
          await session.abortTransaction();
          throw err;
        } finally {
          session.endSession();
        }
      }
    }
  } catch (err) {
    console.error('Error in checkMatches:', err);
  }
}
const createItem = async (req, res) => {
  try {
    const { type, title, description, category, location, date } = req.body;
    
    if (!type || !title || !category || !location || !date) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    let imageUrl = '';
    if (req.file) {
      if (!req.file.path) {
        throw new Error('File upload failed');
      }
      imageUrl = req.file.path;
    }
    const item = await Item.create({
      type,
      title,
      description,
      category,
      location,
      date: new Date(date),
      image: imageUrl,
      user: req.user._id,
      status: 'open'
    });
    checkMatches(item).catch(err => 
      console.error('Background matching error:', err)
    );
    res.status(201).json(item);
  } catch (err) {
    console.error('Error in createItem:', err);
    res.status(500).json({ 
      message: 'Error creating item',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};
const getMatches = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id)
      .populate('matchedWith', 'title image user');
      
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    const matches = await Item.find({
      $or: [
        { _id: item.matchedWith },
        { matchedWith: item._id }
      ]
    }).populate('user', 'username email');
    res.json({
      item,
      matches
    });
  } catch (err) {
    console.error('Error in getMatches:', err);
    res.status(500).json({ 
      message: 'Error finding matches',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};
module.exports = { 
  getItems, 
  createItem,
  getMatches
};
