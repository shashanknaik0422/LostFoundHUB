const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  }],
  messages: [{
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, trim: true },
    timestamp: { type: Date, default: Date.now },
  }],
  lostItem: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  foundItem: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  lastActive: { type: Date, default: Date.now }
}, {
  timestamps: true,
});
const Chat = mongoose.models.Chat || mongoose.model('Chat', chatSchema);
module.exports = Chat;

