# Project Demonstration
Fullstack course project demo video ->
[Booking System - Fullstack Project](https://youtu.be/OqF-y2R5MfI?si=SH8DRsq2OFry3_dh)

# Booking System

## Description

Booking System is a full-stack appointment booking application built with MongoDB, Express, React and Node.js. Calendar owners set their opening hours and share a booking link. Customers can choose a time and book an appointment without creating an account.

A calendar can follow a weekly schedule, open only on specific dates, or combine both. For example, a tutor can offer lessons every Monday, close for a holiday and add a single Saturday session without changing the rest of the schedule.

## Table of Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Technologies](#technologies)
- [How booking works](#how-booking-works)
- [Project structure](#project-structure)
- [Installation](#installation)
- [Usage](#usage)
- [Testing](#testing)
- [Known limitations](#known-limitations)
- [Future improvements](#future-improvements)
- [AI usage declaration](#ai-usage-declaration)
- [Author](#author)

## Screenshots

### Owner's weekly calendar

Green shading shows opening hours. Blue shows confirmed bookings. The owner can switch between week and month views.

<img width="1703" height="1101" alt="image" src="https://github.com/user-attachments/assets/f434ada1-3b95-4c28-9178-a86402d822fb" />



### Editing a single date

The owner can change one day's hours or add a second time range to leave a break between appointments.

<img width="544" height="526" alt="image" src="https://github.com/user-attachments/assets/56755ab0-a33c-4d15-a432-c4c414a2061d" />


### Customer view

Customers can use the public booking link to select an available time slot highlighted in green and book an appointment.

<img width="1175" height="964" alt="image" src="https://github.com/user-attachments/assets/dce03004-2ce0-4284-a32e-f417fe0d7982" />


## Features

### Calendar owners

- Register, sign in and manage multiple calendars from a dashboard.
- Edit the calendar name and description, or delete a calendar and its bookings.
- Set weekly opening hours and override them for individual dates.
- Choose the appointment duration, booking window and minimum notice.
- Switch between private and public visibility and copy a booking link.
- View confirmed appointments, inspect customer details and cancel bookings.

### Customers

- Open a shared link without signing in.
- Browse available appointments by week or day.
- Select a time, enter a name and email address, and receive confirmation on the booking page.

## Technologies

| Area | Technologies | Purpose |
| --- | --- | --- |
| Frontend | React, TypeScript, Vite, React Router | Pages, forms, navigation and development server |
| Interface | FullCalendar, Tailwind CSS, Lucide React | Calendar interactions, responsive layouts and icons |
| Backend | Node.js, Express, TypeScript, tsx | REST API and development server |
| Database | MongoDB, Mongoose | Users, calendar settings, bookings and indexes |
| Authentication and validation | bcrypt, jsonwebtoken, express-validator | Password hashing, JWT authentication and request validation |
| Dates and times | temporal-polyfill, @js-temporal/polyfill | Calendar dates, time zones and appointment calculations |

## How booking works

### Availability

The server calculates appointment times from the calendar settings. A date-specific schedule replaces the weekly hours for that date. An empty override closes the day. Removing the override restores the weekly schedule.

For example, opening from 09:00 to 12:00 and 13:00 to 15:00 produces ten 30-minute appointments before booking restrictions are applied. The lunch break stays unavailable.

| Setting | Options | Default |
| --- | --- | --- |
| Appointment duration | 15, 30 or 60 minutes | 30 minutes |
| Booking window | 7, 14, 30, 60 or 90 days | 30 days |
| Minimum notice | 0, 1, 2, 12 or 24 hours | 1 hour |
| Visibility | Private or public | Private |

The booking window moves forward each day and includes today. Minimum notice is the time a customer must leave between making a booking and the appointment starting. The default calendar time zone is `Europe/Helsinki`.

### Preventing overlapping bookings

The server checks the selected start time against the current schedule and calculates the end time. Each booking stores the minutes it occupies in `occupiedMinutes`. A 09:00–09:30 booking occupies 09:00 through 09:29, so another appointment can start at 09:30.

A [unique MongoDB index](server/src/models/Booking.ts) on the calendar ID and occupied minutes applies only to confirmed bookings. If two requests try to reserve overlapping times on the same calendar, only one can succeed. The other receives `409 Conflict`. Cancelling a booking releases those minutes while keeping the booking record.

## Project structure

| Path | Contents |
| --- | --- |
| [client/src/pages](client/src/pages) | Authentication, dashboard, owner calendar and public booking pages |
| [client/src/components](client/src/components) | Header and dialogs for calendars, hours and bookings |
| [client/src/context](client/src/context) | Shared authentication state |
| [server/index.ts](server/index.ts) | Express setup, database initialization and route registration |
| [server/src/config](server/src/config) | MongoDB connection |
| [server/src/controllers](server/src/controllers) | User, calendar and booking operations |
| [server/src/middleware](server/src/middleware) | Authentication and error handling |
| [server/src/models](server/src/models) | Mongoose schemas and indexes |
| [server/src/routes](server/src/routes) | API endpoints |
| [server/src/utils](server/src/utils) | Time slot generation and availability calculations |
| [server/src/validators](server/src/validators) | Request validation |

## Installation

### Requirements

Install Git, Node.js with npm and MongoDB. The instructions below assume a local MongoDB instance.

### 1. Clone the repository

```bash
git clone https://github.com/danielpehkonen/booking-system-mern.git
cd booking-system-mern
```

### 2. Install dependencies

Run both commands from the repository root. The client and server have separate lockfiles.

```bash
npm ci --prefix client
npm ci --prefix server
```

### 3. Configure the backend

Generate a random JWT secret locally.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Create `server/.env` and replace the placeholder with the generated value. Keep this file out of Git.

```dotenv
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/reservationdb
JWT_SECRET=replace_with_the_generated_value
```

### 4. Start MongoDB

On Linux systems with MongoDB installed as a systemd service, run the following command.

```bash
sudo systemctl start mongod
```

### 5. Start the backend

From the repository root, run the following commands and leave the terminal open.

```bash
cd server
npm run dev
```

The API listens on `http://localhost:3000` by default.

### 6. Start the frontend

Open a second terminal at the repository root.

```bash
cd client
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) or the address printed by Vite. The [Vite configuration](client/vite.config.ts) forwards requests under `/api` to port 3000. If you change the backend port, update the proxy target as well.

## Usage

### Create and publish a calendar

1. Select **Register**, enter your email address and confirm your password. Registration signs you in automatically.
2. Create a calendar on the dashboard and open its card.
3. Select **Edit weekly hours**. Choose an appointment duration, a booking window and a minimum notice period.
4. Add one or more time ranges and select **Save hours**. For an irregular schedule, leave the weekly hours empty and add individual dates instead.
5. Switch the calendar to **Public** and select **Copy booking link**.

### Change one day's hours

Select a date heading or drag across a time range in the week view. Review the hours for that date and select **Save changes**. To close the day, remove all ranges and save. Use **Restore weekly hours** to remove an existing override.

### Book an appointment

Open the shared link in a private browser window to try the customer view. Select an available time, enter a name and email address, and confirm the booking. A local link such as `http://localhost:5173/book/<id>` only works on the machine running the frontend.

### Manage bookings

Open the owner's calendar and select a confirmed appointment to see its details. Choose **Cancel booking** and confirm the cancellation. The time becomes available again if it still meets the calendar's booking rules.

Switching a calendar to **Private** stops new public bookings and preserves existing appointments. **Deleting a calendar permanently removes its associated bookings**, including cancelled ones.

## Testing

Testing was minimal and consisted mainly of manual checks in the browser and Postman. I plan to add unit tests for time slot generation and booking rules in a future update.

## Known limitations

- Customers need the calendar owner to cancel an appointment.
- The application does not send confirmation or cancellation emails.
- The project currently relies on manual checks for booking flows.

## Future improvements

- Send email confirmations with a link for cancellation or rescheduling.
- Add rate limiting to authentication and public booking endpoints.
- Automate tests for concurrent bookings, date overrides and daylight saving time changes.

## AI usage declaration

I used ChatGPT to review programming concepts, and help write this README.

## Author

[Daniel Pehkonen](https://github.com/danielpehkonen)
