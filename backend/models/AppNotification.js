const mongoose = require('mongoose');

const appNotificationSchema = new mongoose.Schema({
  type: { type: String, required: true },
  title: { type: String, required: true },
  body: { type: String, default: '' },
  forAdmin: { type: Boolean, default: false },
  toUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  fromUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  read: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('AppNotification', appNotificationSchema);
