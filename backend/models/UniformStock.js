const mongoose = require('mongoose');

/** Single settings doc: counts and unit prices for uniform items */
const uniformStockSchema = new mongoose.Schema({
  shirt: { qty: { type: Number, default: 0 }, unitPrice: { type: Number, default: 0 } },
  pant: { qty: { type: Number, default: 0 }, unitPrice: { type: Number, default: 0 } },
  shoe: { qty: { type: Number, default: 0 }, unitPrice: { type: Number, default: 0 } },
  cap: { qty: { type: Number, default: 0 }, unitPrice: { type: Number, default: 0 } },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('UniformStock', uniformStockSchema);
