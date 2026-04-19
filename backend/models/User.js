const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ['admin', 'manager', 'rounder_supervisor', 'employee'],
    default: 'employee',
  },
  designation: { type: String },
  phone: { type: String },
  profilePhoto: { type: String, default: null },
  address: { type: String },
  idNumber: { type: String },
  idProofPhoto: { type: String },
  signature: { type: String },
  assignedClient: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
  isActive: { type: Boolean, default: true },
  // Live location controls:
  // - canShareLocation: admin-controlled permission to show ON/OFF toggle
  // - isSharingLocation: user-controlled switch (effective only when canShareLocation=true)
  // - isOnDuty: user duty status (admin dashboard uses this)
  canShareLocation: { type: Boolean, default: false },
  isSharingLocation: { type: Boolean, default: false },
  isOnDuty: { type: Boolean, default: false },
  paymentHistory: [{
    amount: Number,
    date: Date,
    description: String,
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  }],
  totalPaid: { type: Number, default: 0 },
  /** Cash pool for managers/supervisors paying salaries (deducted on salary transfer) */
  operatingBalance: { type: Number, default: 0 },
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (password) {
  return bcrypt.compare(password, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
