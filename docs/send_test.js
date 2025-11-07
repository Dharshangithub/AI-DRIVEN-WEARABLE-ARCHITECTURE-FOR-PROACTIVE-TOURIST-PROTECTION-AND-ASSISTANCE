// Simple Node script to POST sample data to backend and demonstrate alert flow
// Usage: node send_test.js [url]

const axios = require('axios')
const fs = require('fs')
const path = require('path')

const url = process.argv[2] || 'http://localhost:4000/api/sensorData'
const samplePath = path.join(__dirname, 'sample_data.json')
const payload = JSON.parse(fs.readFileSync(samplePath, 'utf8'))

axios.post(url, payload).then(r => {
  console.log('Posted sample data, backend responded with:', r.data)
}).catch(err => {
  console.error('Error posting sample data:', err.message)
})
