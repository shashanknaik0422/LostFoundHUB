const mongoose = require('mongoose');
const Chat = require('../models/chat');
const Item = require('../models/item');
const createError = require('http-errors');
const startChat = async (req, res, next) => {
  try {
    const { itemId } = req.body;
    const item = await Item.findById(itemId);
    if (!item || !item.matchedWith) return next(createError(404, 'No matched item found.'));
    const chat = await Chat.findOne({ $or: [ { lostItem: item._id, foundItem: item.matchedWith }, { lostItem: item.matchedWith, foundItem: item._id } ] });
    if (!chat) return next(createError(404, 'Chat not found for these items.'));
    if (!chat.participants.map(p => p.toString()).includes(req.user.id)) return next(createError(403, 'Unauthorized.'));
    res.status(200).json({ success: true, chatId: chat._id });
  } catch (err) { next(err); }
};
const getChat = async (req, res, next) => {
    try {
        const { itemId } = req.params;
        const item = await Item.findById(itemId);
        if (!item || !item.matchedWith) return next(createError(404, 'No matched chat found.'));
        const chat = await Chat.findOne({ $or: [ { lostItem: item._id, foundItem: item.matchedWith }, { lostItem: item.matchedWith, foundItem: item._id } ] }).populate('participants', 'username');
        if (!chat) return next(createError(404, 'Chat not found.'));
        if (!chat.participants.map(p => p._id.toString()).includes(req.user.id)) return next(createError(403, 'Unauthorized.'));
        res.status(200).json({ success: true, chat });
    } catch (err) { next(err); }
};
const getChatMessages = async (req, res, next) => {
  try {
    const { chatId } = req.params;
    const chat = await Chat.findById(chatId)
      .populate('participants', 'username')
      .populate('messages.sender', 'username')
      .populate('lostItem foundItem', 'status title'); 
    if (!chat) return next(createError(404, 'Chat not found.'));
    if (!chat.participants.map(p => p._id.toString()).includes(req.user.id)) return next(createError(403, 'Unauthorized.'));
    res.status(200).json({ success: true, chat });
  } catch (err) { next(err); }
};
const sendMessage = async (req, res, next) => {
  try {
    const { chatId } = req.params;
    const { content } = req.body;
    const senderId = req.user.id;
    if (!content || content.trim() === '') return next(createError(400, 'Message cannot be empty.'));
    const chat = await Chat.findById(chatId);
    if (!chat) return next(createError(404, 'Chat not found.'));
    if (!chat.participants.map(p => p.toString()).includes(senderId)) return next(createError(403, 'Unauthorized.'));
    const message = { sender: senderId, content: content.trim() };
    chat.messages.push(message);
    chat.lastActive = new Date();
    await chat.save();
    res.status(201).json({ success: true, message });
  } catch (err) { next(err); }
};
const resolveChat = async (req, res, next) => {
    try {
        const { chatId } = req.params;
        const currentUserId = req.user.id;
        const chat = await Chat.findById(chatId);
        if (!chat) return next(createError(404, 'Chat not found.'));
        if (!chat.participants.map(p => p.toString()).includes(currentUserId)) return next(createError(403, 'You are not authorized.'));
        await Item.updateMany({ _id: { $in: [chat.lostItem, chat.foundItem] } }, { $set: { status: 'resolved' } });
        res.status(200).json({ success: true, message: 'Exchange resolved.' });
    } catch(err) { next(err); }
};
const rejectMatch = async (req, res, next) => {
    try {
        const { chatId } = req.params;
        const chat = await Chat.findById(chatId);
        if (!chat) {
            return next(createError(404, 'Chat not found.'));
        }
        if (!chat.participants.map(p => p.toString()).includes(req.user.id)) {
            return next(createError(403, 'You are not authorized.'));
        }
        await Item.updateMany(
            { _id: { $in: [chat.lostItem, chat.foundItem] } },
            { $set: { status: 'open', matched: false }, $unset: { matchedWith: "" } }
        );
        await Chat.findByIdAndDelete(chatId);

        res.status(200).json({ success: true, message: 'Match rejected.' });

    } catch(err) {
        next(err);
    }
};
module.exports = {
  startChat,
  getChat,
  getChatMessages,
  sendMessage,
  resolveChat,
  rejectMatch
};




