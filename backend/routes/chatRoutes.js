const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  startChat,
  getChat,
  sendMessage,
  getChatMessages,
  resolveChat,
  rejectMatch
} = require('../controllers/chatController');
router.post('/start', protect, startChat);
router.get('/:itemId', protect, getChat);
router.post('/message/:chatId', protect, sendMessage);
router.get('/messages/:chatId', protect, getChatMessages);
router.post('/:chatId/resolve', protect, resolveChat);
router.post('/:chatId/reject', protect, rejectMatch);
module.exports = router;




