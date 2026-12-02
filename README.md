# DineBook — Digital Restaurant Table Booking

A runnable full-stack demonstration for restaurant discovery, menu browsing, date/time booking, table selection, advance-payment simulation, booking history, and PDF receipts.

## Tech
- Frontend: React, Vite, React Router, Lucide icons, jsPDF
- Backend: Node.js, Express, MongoDB/Mongoose, JWT
- Payment: **Demo payment only** (no real money is collected)

## Requirements
Install Node.js 18+ and create a MongoDB Atlas cluster (or run MongoDB locally).

## Setup
### 1) Backend
Open a terminal in `server`:
```bash
npm install
```
Copy `.env.example` to `.env` and fill in your MongoDB URI and a long JWT secret.
```bash
npm run dev
```
API: `http://localhost:5000/api`; health endpoint: `http://localhost:5000/api/health`.

### 2) Frontend
Open another terminal in `client`:
```bash
npm install
npm run dev
```
Open the Vite URL printed (normally `http://localhost:5173`).

## Demo flow
1. Register a user / log in.
2. Explore demo restaurants (seeded into MongoDB on first request).
3. Open a restaurant, browse menu and book a date/time/table.
4. Complete the required advance payment in the test checkout. A booking remains pending until payment succeeds; pressing Pay simulates success. No payment details are collected and no money is charged.
5. Download the receipt PDF, view My Bookings, or cancel an active booking. Cancelling permanently deletes the booking record; a paid demo advance is non-refundable.

## Restaurant admin setup
1. Register a normal account for the restaurant manager.
2. Find the restaurant's MongoDB `_id` in the `restaurants` collection.
3. Assign that account to the restaurant in `mongosh`:
   ```js
   db.users.updateOne(
     { email: "manager@example.com" },
     { $set: { role: "admin", restaurant: ObjectId("<restaurant-id>") } }
   )
   ```
4. Sign out and sign back in. Restaurant admins are sent to `/restaurant-admin` and can only view bookings for their assigned restaurant. They can mark bookings completed or cancel them; cancellation permanently deletes the booking and does not refund a paid demo advance.

Only one admin account can be assigned to each restaurant. Public registration always creates a customer account; restaurant admin roles must be assigned manually.

## Deploy to Render
1. Push this repository's `main` branch to GitHub.
2. In Render, choose **New → Blueprint**, connect `sujeethparamasivam/Dinebook`, and deploy the `render.yaml` Blueprint.
3. When prompted, enter `MONGODB_URI` using your MongoDB Atlas connection string. Render generates `JWT_SECRET` automatically; do not commit either value.
4. In MongoDB Atlas, allow connections from Render. For Hobby/free services, Render's outbound IPs are not fixed; use an appropriate Atlas IP access rule.
5. After deployment, check `https://dinebook-api-gcef.onrender.com/api/health` and open `https://dinebook-web.onrender.com`.

The Blueprint creates a free Node API service and a static React site. Render assigned the API hostname `dinebook-api-gcef.onrender.com`; its URL is configured in the frontend's `VITE_API_URL`. `CLIENT_URL` is set to the frontend hostname. If Render reports either name is unavailable and you rename a service, update the matching URL in `render.yaml` before deploying. Free web services can sleep when idle, so the first API request may take longer.

## Notes before real deployment
- Demo restaurants, menu, ratings, locations, opening times and photos are sample data. Verify and replace with actual restaurants before publication.
- The payment route is a simulation and does not collect money. Integrate and verify a payment provider before collecting real payments.
- For production concurrency protection, implement a database-backed reservation lock/unique booking-slot strategy and transaction/expiry logic. This starter checks existing bookings but is not a high-concurrency reservation guarantee.
- Add restaurant-owner/admin management, email/SMS notifications, a production cancellation/refund policy, and privacy/terms before production.
- Configure `CLIENT_URL`, API URL and secrets for deployment. Do not commit `.env`.
