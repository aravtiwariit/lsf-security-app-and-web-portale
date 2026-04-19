const mongoose = require('mongoose');

const billRecordSchema = new mongoose.Schema({
  month: { type: String, required: true },
  clientName: { type: String, required: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
  amount: { type: Number, required: true },
  paid: { type: Boolean, default: false },
  billData: { type: mongoose.Schema.Types.Mixed, default: {} },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

billRecordSchema.index({ month: 1, clientName: 1 });

module.exports = mongoose.model('BillRecord', billRecordSchema);
