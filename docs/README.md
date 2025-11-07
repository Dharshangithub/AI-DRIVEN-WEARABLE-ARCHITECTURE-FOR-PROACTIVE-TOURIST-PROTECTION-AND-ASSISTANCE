# Setup & Usage

## Overview
This repo contains three parts:
- Frontend (React + Tailwind)
- Backend (Node.js + Express + Socket.IO)
- AI service (Flask)

## Environment
Create `.env` files for each service with required variables. See each service README or the examples below.

### Backend env (example `.env`)
PORT=4000
MONGODB_URI=your_mongodb_uri_here
API_KEY=changeme
AI_SERVICE_URL=http://localhost:5000
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM_NUMBER=
ADMIN_PHONE=

### Frontend env (example `.env` in `frontend`)
VITE_BACKEND_URL=http://localhost:4000
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_GOOGLE_MAPS_API_KEY=

### AI service env
BACKEND_URL=http://localhost:4000

## Run locally (quick)
1. Backend
   - cd backend
   - npm install
   - npm start

2. AI service
   - cd ai-service
   - python -m venv venv
   - venv\Scripts\activate (Windows)
   - pip install -r requirements.txt
   - python app.py

3. Frontend
   - cd frontend
   - npm install
   - npm run dev

## Testing sensor data (sample payload)
POST http://localhost:4000/api/sensorData
Content-Type: application/json

{
  "userId": "user123",
  "timestamp": 1699267200000,
  "heartRate": 130,
  "SpO2": 88,
  "temp": 36.7,
  "latitude": 12.9716,
  "longitude": 77.5946,
  "accel": {"x":0.1, "y":0.2, "z":9.7}
}

This payload should trigger the AI microservice to flag an alert (high HR, low SpO2 or fall).

### Twilio SMS test

You can test sending an SMS via the backend test endpoint. First set your Twilio credentials in `backend/.env`:

TWILIO_ACCOUNT_SID=your_sid
TWILIO_AUTH_TOKEN=your_token
TWILIO_FROM_NUMBER=+1234567890
ADMIN_PHONE=+19876543210

Then start the backend and call the test endpoint:

POST http://localhost:4000/api/test-sms
Content-Type: application/json

{
   "to": "+19876543210",    // optional; will fallback to ADMIN_PHONE
   "body": "Test alert from STSS"
}

Or run the helper script from `docs`:

```powershell
cd docs
npm install axios
node twilio_test.js http://localhost:4000/api/test-sms +19876543210 "Test from local"
```

If Twilio is not configured the backend will return a mocked response and log what it would send.
