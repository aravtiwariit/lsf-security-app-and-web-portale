const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema({
  buildingName: { type: String, required: true, trim: true },
  address: { type: String },
  gstNumber: { type: String },
  mobileNumber: { type: String },
  email: { type: String },
  workers: {
    watchman: { count: { type: Number, default: 0 }, rate: { type: Number, default: 0 } },
    bouncer: { count: { type: Number, default: 0 }, rate: { type: Number, default: 0 } },
    sweeper: { count: { type: Number, default: 0 }, rate: { type: Number, default: 0 } },
  },
  files: [{ type: String }],
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Client', clientSchema);
