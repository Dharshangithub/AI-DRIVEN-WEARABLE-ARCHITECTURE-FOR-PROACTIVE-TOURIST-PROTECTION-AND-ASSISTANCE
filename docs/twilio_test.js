// Simple script to call backend /api/test-sms to send a Twilio test SMS
// Usage: node twilio_test.js [backendUrl] [phone] [message]

const axios = require('axios')
const url = process.argv[2] || 'http://localhost:4000/api/test-sms'
const phone = process.argv[3] // optional, fallback to ADMIN_PHONE on backend
const message = process.argv.slice(4).join(' ') || 'Test alert from Smart Tourist Safety System'

axios.post(url, { to: phone, body: message }).then(r => {
  console.log('Backend response:', r.data)
}).catch(err => {
  console.error('Error calling test-sms:', err.message)
})
