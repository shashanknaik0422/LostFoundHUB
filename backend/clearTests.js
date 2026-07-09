require('dotenv').config({ path: './.env' });
const mongoose = require('mongoose');
const connectDB = require('./config/db'); 
const User = require('./models/User'); 
const Item = require('./models/item');
const Chat = require('./models/chat');
const clearData = async () => {
  try {
    await connectDB();
    console.log('Database connected. Clearing data...');
    await User.deleteMany();
    await Item.deleteMany();
    await Chat.deleteMany();
    console.log('Data successfully cleared!');
    process.exit();
  } catch (error) {
    console.error('Error clearing data:', error);
    process.exit(1); 
  }
};
clearData();