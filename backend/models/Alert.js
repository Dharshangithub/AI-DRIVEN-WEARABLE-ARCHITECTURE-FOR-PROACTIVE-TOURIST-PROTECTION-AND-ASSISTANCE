const mongoose = require('mongoose')

const AlertSchema = new mongoose.Schema({
  alertType: { type: String, required: true },
  userId: { type: String },
  location: { lat: Number, lng: Number },
  timestamp: { type: Number, default: Date.now },
  resolvedStatus: { type: Boolean, default: false },
  raw: { type: mongoose.Schema.Types.Mixed }
}, { timestamps: true })

module.exports = mongoose.model('Alert', AlertSchema)
