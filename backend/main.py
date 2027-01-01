
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import sqlite3

# Total restaurant capacity per time slot
TOTAL_SEATS = 7

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

def create_database():
    connection = sqlite3.connect("restaurant.db")

    connection.execute("""
        CREATE TABLE IF NOT EXISTS reservations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_name TEXT NOT NULL,
            phone TEXT NOT NULL,
            booking_date TEXT NOT NULL,
            booking_time TEXT NOT NULL,
            guests INTEGER NOT NULL
        )
    """)

    connection.commit()
    connection.close()


create_database()


class Booking(BaseModel):
    customer_name: str
    phone: str
    booking_date: str
    booking_time: str
    guests: int


@app.get("/")
def home():
    return {"message": "Restaurant backend is running!"}


@app.get("/availability")
def check_availability(
    booking_date: str,
    booking_time: str,
    guests: int
):
    if guests < 1 or guests > TOTAL_SEATS:
        raise HTTPException(
            status_code=400,
            detail=f"Guests must be between 1 and {TOTAL_SEATS}"
        )

    connection = sqlite3.connect("restaurant.db")
    cursor = connection.cursor()

    cursor.execute("""
        SELECT COALESCE(SUM(guests), 0)
        FROM reservations
        WHERE booking_date = ?
        AND booking_time = ?
    """, (booking_date, booking_time))

    booked_seats = cursor.fetchone()[0]
    connection.close()

    available_seats = TOTAL_SEATS - booked_seats

    return {
        "booking_date": booking_date,
        "booking_time": booking_time,
        "total_seats": TOTAL_SEATS,
        "booked_seats": booked_seats,
        "available_seats": available_seats,
        "requested_guests": guests,
        "is_available": guests <= available_seats
    }


@app.post("/bookings")
def create_booking(booking: Booking):

    if booking.guests < 1 or booking.guests > TOTAL_SEATS:
        raise HTTPException(
            status_code=400,
            detail=f"Guests must be between 1 and {TOTAL_SEATS}"
        )

    connection = sqlite3.connect("restaurant.db")
    cursor = connection.cursor()

    try:
        cursor.execute("BEGIN IMMEDIATE")

        cursor.execute("""
            SELECT COALESCE(SUM(guests), 0)
            FROM reservations
            WHERE booking_date = ?
            AND booking_time = ?
        """, (
            booking.booking_date,
            booking.booking_time
        ))

        booked_seats = cursor.fetchone()[0]
        available_seats = TOTAL_SEATS - booked_seats

        if booking.guests > available_seats:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Sorry! Only {available_seats} seats are "
                    f"available for {booking.booking_time}."
                )
            )

        cursor.execute("""
            INSERT INTO reservations (
                customer_name,
                phone,
                booking_date,
                booking_time,
                guests
            )
            VALUES (?, ?, ?, ?, ?)
        """, (
            booking.customer_name,
            booking.phone,
            booking.booking_date,
            booking.booking_time,
            booking.guests
        ))

        booking_id = cursor.lastrowid
        connection.commit()

        return {
            "message": "Booking saved successfully!",
            "booking_id": booking_id,
            "available_seats_after_booking": (
                available_seats - booking.guests
            )
        }

    except HTTPException:
        connection.rollback()
        raise

    except Exception as error:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

    finally:
        connection.close()


@app.get("/bookings")
def get_bookings():

    connection = sqlite3.connect("restaurant.db")
    connection.row_factory = sqlite3.Row

    cursor = connection.cursor()
    cursor.execute("""
        SELECT * FROM reservations
        ORDER BY id DESC
    """)

    bookings = [
        dict(row)
        for row in cursor.fetchall()
    ]

    connection.close()

    return bookings
