const mongoose = require('mongoose')

const SensorSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  timestamp: { type: Number, default: Date.now },
  heartRate: Number,
  SpO2: Number,
  temp: Number,
  latitude: Number,
  longitude: Number,
  accel: { type: mongoose.Schema.Types.Mixed },
  receivedAt: { type: Number, default: Date.now }
}, { timestamps: true })

module.exports = mongoose.model('SensorData', SensorSchema)
