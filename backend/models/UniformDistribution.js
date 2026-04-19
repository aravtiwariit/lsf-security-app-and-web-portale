const mongoose = require('mongoose');

const uniformDistributionSchema = new mongoose.Schema({
  employeeUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    kind: { type: String, enum: ['shirt', 'pant', 'shoe', 'cap'], required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, default: 0 },
  }],
  totalAmount: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('UniformDistribution', uniformDistributionSchema);
