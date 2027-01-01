

# DINEHOUSE – AI Restaurant Reservation System

DINEHOUSE is an AI-powered restaurant reservation application that allows customers to book tables through a web interface or a voice-based AI assistant.

## Features

- Make restaurant reservations through a web interface.
- Voice-based reservations using Vapi AI.
- Check table availability before confirming bookings.
- Prevent overbooking with server-side capacity validation.
- View reservations through an admin dashboard.
- Store reservation details in an SQLite database.

## Tech Stack

**Frontend**
- React.js
- Vite
- JavaScript
- CSS

**Backend**
- Python
- FastAPI
- SQLite
- REST APIs

**Voice AI Integration**
- Vapi AI
- Vapi Web SDK
- Ngrok for local backend connectivity during development

## Architecture

1. Customers interact with the React application or Vapi voice assistant.
2. The Vapi assistant uses configured tools to check availability and create reservations.
3. The FastAPI backend processes requests through REST API endpoints.
4. SQLite stores reservation information.
5. The application returns booking confirmations and availability details.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Check backend status |
| GET | `/availability` | Check available seats |
| POST | `/bookings` | Create a reservation |
| GET | `/bookings` | Retrieve reservations |

## Run Locally

### 1. Clone the repository

```bash
git clone https://github.com/mahammadshahil74-sys/dinehouse-ai-restaurant-reservation.git
cd dinehouse-ai-restaurant-reservation
```

### 2. Start the backend

```bash
cd backend
python -m venv .venv
```

Activate the environment on Windows:

```powershell
.venv\Scripts\activate
```

Install dependencies:

```bash
pip install fastapi uvicorn
```

Start FastAPI:

```bash
python -m uvicorn main:app --reload
```

Backend: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

## Project Purpose

This project demonstrates full-stack application development, REST API integration, database operations, reservation validation, and voice AI integration.

---

**Developer:** Mahammad Shahil

**GitHub:** https://github.com/mahammadshahil74-sys