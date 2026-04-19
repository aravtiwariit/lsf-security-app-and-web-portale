const mongoose = require('mongoose');

const feedSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  photo: { type: String, required: true },
  caption: { type: String, default: '' },
  assignedClient: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
  location: {
    latitude: Number,
    longitude: Number,
    address: String,
  },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

module.exports = mongoose.model('Feed', feedSchema);
