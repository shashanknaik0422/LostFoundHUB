const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const itemSchema = new mongoose.Schema({
  type: {
    type: String, 
    enum: ['lost', 'found'], 
    required: true,
  },
  title: { 
    type: String, 
    required: true,
  },
  description: {
    type: String, 
    required: true,
  },
  category: { 
    type: String, 
    required: true,
  },
  location: { 
    type: String, 
    required: true,
  },
  date: {
    type: Date, 
    required: true,
  },
  image: {
    type: String, 
  },
  user: {
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
  },
  status: {
    type: String, 
    enum: ['open', 'resolved', 'potential_match'], 
    default: 'open',
  },
  matched: {
    type: Boolean, 
    default: false,
  },
  matchedWith: {
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Item',
  }
}, {
  timestamps: true, 
});
itemSchema.plugin(mongoosePaginate); 
module.exports = mongoose.model('Item', itemSchema);

