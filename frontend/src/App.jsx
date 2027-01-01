
import { useState, useEffect, useRef } from 'react'
import VapiModule from '@vapi-ai/web'

const Vapi = VapiModule.default
import './App.css'

// Vapi configuration
const VAPI_PUBLIC_KEY = import.meta.env.VITE_VAPI_PUBLIC_KEY
const ASSISTANT_ID = '32010ff0-f59c-4e98-be71-042b5601328e'

// Backend URL
const API_URL = 'http://127.0.0.1:8000'

function App() {
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isAdminOpen, setIsAdminOpen] = useState(false)

  // Booking states
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Vapi voice assistant states
  const vapiRef = useRef(null)
  const [isCallActive, setIsCallActive] = useState(false)
  const [isStarting, setIsStarting] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [callError, setCallError] = useState('')

  // Initialize Vapi
  useEffect(() => {
    if (!VAPI_PUBLIC_KEY) {
      setCallError('Vapi Public Key is missing. Check your .env file.')
      return
    }

    const vapi = new Vapi(VAPI_PUBLIC_KEY)
    vapiRef.current = vapi

    vapi.on('call-start', () => {
      setIsCallActive(true)
      setIsStarting(false)
      setCallError('')
    })

    vapi.on('call-end', () => {
      setIsCallActive(false)
      setIsStarting(false)
      setIsSpeaking(false)
    })

    vapi.on('speech-start', () => {
      setIsSpeaking(true)
    })

    vapi.on('speech-end', () => {
      setIsSpeaking(false)
    })

    vapi.on('error', (err) => {
      console.error('Vapi error:', err)
      setCallError(err?.message || 'Voice assistant error. Please try again.')
      setIsStarting(false)
      setIsCallActive(false)
    })

    return () => {
      vapi.stop()
      vapiRef.current = null
    }
  }, [])

  // Start AI voice call
  async function startAICall() {
    if (!vapiRef.current) {
      setCallError('Vapi is not initialized. Check your Public API key.')
      return
    }

    setCallError('')
    setIsStarting(true)

    try {
      await vapiRef.current.start(ASSISTANT_ID)
    } catch (err) {
      console.error('Could not start Vapi call:', err)
      setCallError(err?.message || 'Could not start the call.')
      setIsStarting(false)
    }
  }

  // End AI voice call
  function endAICall() {
    if (vapiRef.current) {
      vapiRef.current.stop()
    }

    setIsCallActive(false)
    setIsStarting(false)
    setIsSpeaking(false)
  }

  // Fetch bookings from FastAPI
  async function loadBookings() {
    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API_URL}/bookings`)

      if (!response.ok) {
        throw new Error('Could not load bookings')
      }

      const data = await response.json()
      setBookings(data)

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Load bookings whenever admin dashboard opens
  useEffect(() => {
    if (isAdminOpen) {
      loadBookings()
    }
  }, [isAdminOpen])

  // Handle customer booking
  async function handleBooking(event) {
    event.preventDefault()

    const formData = new FormData(event.target)

    const bookingData = {
      customer_name: formData.get('customer_name'),
      phone: formData.get('phone'),
      booking_date: formData.get('booking_date'),
      booking_time: formData.get('booking_time'),
      guests: Number(formData.get('guests'))
    }

    try {
      const response = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(bookingData)
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.detail || 'Booking failed')
      }

      alert(
        'Booking saved successfully! Booking ID: ' +
        result.booking_id
      )

      setIsFormOpen(false)
      event.target.reset()

    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  // Admin Dashboard
  if (isAdminOpen) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#101010',
        color: 'white',
        padding: '30px',
        fontFamily: 'Arial, sans-serif'
      }}>

        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '15px',
          marginBottom: '35px'
        }}>
          <div>
            <h1 style={{
              color: '#d6a354',
              marginBottom: '8px'
            }}>
              DINEHOUSE ADMIN
            </h1>

            <p style={{ color: '#aaa' }}>
              Restaurant Reservation Management
            </p>
          </div>

          <button
            onClick={() => setIsAdminOpen(false)}
            style={buttonStyle}
          >
            Back to Website
          </button>
        </div>

        {/* Dashboard Summary */}
        <div style={{
          background: '#202020',
          border: '1px solid #444',
          borderRadius: '10px',
          padding: '25px',
          maxWidth: '300px',
          marginBottom: '30px'
        }}>
          <p style={{ color: '#aaa', margin: '0 0 10px' }}>
            Total Reservations
          </p>

          <h1 style={{
            color: '#d6a354',
            fontSize: '42px',
            margin: 0
          }}>
            {bookings.length}
          </h1>
        </div>

        {/* Reservation List */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '15px',
          marginBottom: '20px'
        }}>
          <h2>Customer Reservations</h2>

          <button
            onClick={loadBookings}
            disabled={loading}
            style={buttonStyle}
          >
            {loading ? 'Loading...' : 'Refresh Bookings'}
          </button>
        </div>

        {error && (
          <p style={{ color: '#ff7777' }}>
            {error}
          </p>
        )}

        {loading && (
          <p style={{ color: '#aaa' }}>
            Loading reservations from database...
          </p>
        )}

        {!loading && !error && bookings.length === 0 && (
          <div style={{
            background: '#202020',
            padding: '30px',
            borderRadius: '10px',
            color: '#aaa'
          }}>
            No reservations found. Book a table from the website first.
          </div>
        )}

        {!loading && bookings.length > 0 && (
          <div style={{
            overflowX: 'auto',
            background: '#202020',
            borderRadius: '10px',
            border: '1px solid #444'
          }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              minWidth: '750px',
              textAlign: 'left'
            }}>
              <thead>
                <tr style={{
                  background: '#292929',
                  color: '#d6a354'
                }}>
                  <th style={cellStyle}>Booking ID</th>
                  <th style={cellStyle}>Customer Name</th>
                  <th style={cellStyle}>Phone</th>
                  <th style={cellStyle}>Date</th>
                  <th style={cellStyle}>Time</th>
                  <th style={cellStyle}>Guests</th>
                </tr>
              </thead>

              <tbody>
                {bookings.map((booking) => (
                  <tr
                    key={booking.id}
                    style={{ borderTop: '1px solid #444' }}
                  >
                    <td style={cellStyle}>#{booking.id}</td>
                    <td style={cellStyle}>{booking.customer_name}</td>
                    <td style={cellStyle}>{booking.phone}</td>
                    <td style={cellStyle}>{booking.booking_date}</td>
                    <td style={cellStyle}>{booking.booking_time}</td>
                    <td style={cellStyle}>{booking.guests}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    )
  }

  // Main Restaurant Website
  return (
    <div>

      {/* Navigation */}
      <nav className="navbar">
        <h2 className="logo">
          DINE<span>HOUSE</span>
        </h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#menu">Menu</a>
          <a href="#about">About</a>
        </div>

        <div style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap'
        }}>
          <button
            className="nav-button"
            onClick={() => setIsAdminOpen(true)}
          >
            Admin Dashboard
          </button>

          <button
            className="nav-button"
            onClick={() => setIsFormOpen(true)}
          >
            Book a Table
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero" id="home">
        <div className="hero-content">

          <p className="tagline">
            WELCOME TO DINEHOUSE
          </p>

          <h1>
            Good Food.<br />
            Great Moments.
          </h1>

          <p className="description">
            Experience delicious food, warm hospitality,
            and unforgettable dining moments.
          </p>

          <button
            className="book-button"
            onClick={() => setIsFormOpen(true)}
          >
            Reserve Your Table
          </button>

        </div>
      </section>

      {/* About Section */}
      <section className="about" id="about">
        <p className="tagline">OUR STORY</p>

        <h2>
          A place for great food and memories.
        </h2>

        <p>
          Enjoy freshly prepared dishes in a welcoming
          atmosphere. We look forward to serving you.
        </p>
      </section>

      {/* Booking Popup */}
      {isFormOpen && (
        <div className="modal-overlay">
          <div className="booking-form">

            <button
              className="close-button"
              onClick={() => setIsFormOpen(false)}
            >
              ✕
            </button>

            <p className="tagline">DINEHOUSE</p>

            <h2>Reserve Your Table</h2>

            <p className="form-description">
              Fill in your details to request a reservation.
            </p>

            <form onSubmit={handleBooking}>
              <label>Your Name</label>
              <input
                type="text"
                name="customer_name"
                placeholder="Enter your name"
                required
              />

              <label>Phone Number</label>
              <input
                type="tel"
                name="phone"
                placeholder="Enter your phone number"
                required
              />

              <label>Booking Date</label>
              <input
                type="date"
                name="booking_date"
                required
              />

              <label>Booking Time</label>
              <input
                type="time"
                name="booking_time"
                required
              />

              <label>Number of Guests</label>
              <select
                name="guests"
                required
                defaultValue=""
              >
                <option value="" disabled>
                  Select guests
                </option>

                <option value="1">1 Guest</option>
                <option value="2">2 Guests</option>
                <option value="3">3 Guests</option>
                <option value="4">4 Guests</option>
                <option value="5">5 Guests</option>
                <option value="6">6 Guests</option>
              </select>

              <button
                type="submit"
                className="submit-button"
              >
                Confirm Booking
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Floating AI Voice Assistant */}
      <div style={{
        position: 'fixed',
        bottom: '25px',
        right: '25px',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: '10px'
      }}>

        {callError && (
          <div style={{
            background: '#fff',
            color: '#b00020',
            padding: '12px 16px',
            borderRadius: '10px',
            maxWidth: '280px',
            boxShadow: '0 3px 12px #0003',
            fontSize: '13px'
          }}>
            {callError}
          </div>
        )}

        {isCallActive && (
          <div style={{
            background: '#202020',
            color: 'white',
            padding: '12px 18px',
            borderRadius: '10px',
            fontSize: '14px'
          }}>
            {isSpeaking
              ? 'DINEHOUSE AI is speaking...'
              : 'Listening to you...'}
          </div>
        )}

        <button
          onClick={isCallActive ? endAICall : startAICall}
          disabled={isStarting}
          style={{
            background: isCallActive ? '#d9534f' : '#d6a354',
            color: isCallActive ? '#fff' : '#111',
            border: 'none',
            borderRadius: '50px',
            padding: '16px 24px',
            fontSize: '16px',
            fontWeight: 'bold',
            cursor: isStarting ? 'wait' : 'pointer',
            boxShadow: '0 4px 15px #0004',
            opacity: isStarting ? 0.7 : 1
          }}
        >
          {isStarting
            ? 'Connecting...'
            : isCallActive
              ? 'End AI Call'
              : '🎙️ Talk to AI Assistant'}
        </button>
      </div>

    </div>
  )
}

// Dashboard styles
const buttonStyle = {
  background: '#d6a354',
  color: '#111',
  border: 'none',
  padding: '12px 20px',
  borderRadius: '5px',
  fontWeight: 'bold',
  cursor: 'pointer'
}

const cellStyle = {
  padding: '16px',
  whiteSpace: 'nowrap'
}

export default App
