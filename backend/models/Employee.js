const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  address: { type: String },
  idNumber: { type: String, required: true, unique: true },
  idProofPhoto: { type: String },
  employeePhoto: { type: String },
  signature: { type: String },
  assignedClient: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
  serviceType: { type: String, enum: ['Watchman', 'Bouncer', 'Sweeper'], default: 'Watchman' },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  linkedUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Employee', employeeSchema);
