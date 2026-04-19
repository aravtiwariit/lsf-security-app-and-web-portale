const mongoose = require('mongoose');

const directMessageSchema = new mongoose.Schema({
  fromUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  toUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: ['text', 'image', 'video', 'audio'],
    required: true,
  },
  text: { type: String, default: '' },
  /** Base64 data URL for image / video / audio */
  mediaData: { type: String, default: '' },
  mimeType: { type: String, default: '' },
  read: { type: Boolean, default: false },
}, { timestamps: true });

directMessageSchema.index({ fromUserId: 1, toUserId: 1, createdAt: -1 });
directMessageSchema.index({ toUserId: 1, read: 1 });

module.exports = mongoose.model('DirectMessage', directMessageSchema);
