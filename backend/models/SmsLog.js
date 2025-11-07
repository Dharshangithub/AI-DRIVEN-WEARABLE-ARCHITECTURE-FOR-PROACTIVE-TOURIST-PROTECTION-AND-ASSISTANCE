const mongoose = require('mongoose')

const SmsLogSchema = new mongoose.Schema({
  to: { type: String, required: true },
  from: { type: String },
  body: { type: String },
  status: { type: String, enum: ['pending','sent','failed','mocked'], default: 'pending' },
  attempts: { type: Number, default: 0 },
  error: { type: String },
  result: { type: mongoose.Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now },
  sentAt: { type: Date }
})

module.exports = mongoose.model('SmsLog', SmsLogSchema)
