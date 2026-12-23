# TickPluse — Event Tickets Server (Backend)

**TickPluse Server** is the RESTful API backend for the TickPluse event ticket booking platform. It handles JWT authentication, Google OAuth verification, role-based access control (`attendee`, `organizer`, `admin`), event CRUD with server-side search/filter/sort/pagination, Stripe Checkout payment verification, and atomic seat management in MongoDB.

- **Live Backend API URL:** https://event-tickets-server.vercel.app
- **Live Frontend URL:** https://event-tickets-client-six.vercel.app
- **Backend Repository:** https://github.com/mamun-jsx/Event-Tickets-server
- **Frontend Repository:** https://github.com/mamun-jsx/Event-Tickets-Client

---

## How to Setup Locally

1. **Clone the repository:**
   ```bash
   git clone https://github.com/mamun-jsx/Event-Tickets-server.git
   cd Event-Tickets-server
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create a `.env` file in the root folder:**
   ```env
   PORT=5001
   CLIENT_URL=http://localhost:3000
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_super_secret_jwt_key
   JWT_EXPIRES_IN=7d
   STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
   GOOGLE_CLIENT_ID=your_google_oauth_client_id
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   The API server will run at [http://localhost:5001](http://localhost:5001).

---

## Tech Stack

- **Runtime & Framework:** Node.js (ESM) + Express.js v5
- **Database & ODM:** MongoDB Atlas + Mongoose
- **Authentication & Security:** JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `google-auth-library`, `cors`
- **Payments:** Stripe Checkout (`stripe` SDK — Sandbox / Test Mode)
- **Deployment:** Vercel Serverless (`vercel.json`)

---

## File & Folder Structure

```text
event-tickets-server/
├── package.json
├── vercel.json                       # Vercel serverless routing config
└── src/
    ├── server.js                     # Local HTTP server entry point
    ├── app.js                        # Express app, CORS, DB middleware, routes & error handlers
    ├── config/
    │   └── db.js                     # Cached MongoDB connection via Mongoose
    ├── middlewares/
    │   ├── auth.js                   # isLogin (JWT verify) & checkRole(...roles)
    │   ├── errorHandler.js           # Global Express error handler
    │   └── notFound.js               # 404 route handler
    ├── models/
    │   ├── User.js                   # User schema (fullName, phone, email, password, role, isBlocked)
    │   ├── Event.js                  # Event schema (title, category, price, seats, organizer ref)
    │   └── Booking.js                # Booking schema (user, event, quantity, payment/booking status)
    ├── routes/
    │   └── index.js                  # Central API router
    └── modules/
        ├── auth/                     # Login, Google OAuth & Logout (JWT + httpOnly cookie)
        │   ├── auth.controller.js
        │   ├── auth.route.js
        │   └── auth.service.js
        ├── user/                     # Registration, Admin user management (role & block)
        │   ├── user.controller.js
        │   ├── user.route.js
        │   └── user.service.js
        ├── event/                    # Event CRUD + search, filter, sort, pagination & ownership check
        │   ├── event.controller.js
        │   ├── event.route.js
        │   └── event.service.js
        ├── booking/                  # Stripe Checkout, server verification, atomic seats & cancel
        │   ├── booking.controller.js
        │   ├── booking.route.js
        │   └── booking.service.js
        ├── dashboard/                # Role-based real-time database statistics
        │   ├── dashboard.controller.js
        │   ├── dashboard.route.js
        │   └── dashboard.service.js
        └── health/                   # Server health check
            ├── health.controller.js
            ├── health.route.js
            └── health.service.js
```

---

## Key Design Decisions

- **Modular Architecture (`routes` → `controller` → `service` → `model`):** Separating HTTP request/response handling (`controller`) from business logic (`service`) keeps the codebase clean, easy to debug, and scalable.
- **Server-Side Payment Verification & Atomic Seat Deduction:** A booking is created as `pending` before Stripe Checkout. Only after the server verifies `session.payment_status === "paid"` via Stripe's API does MongoDB atomically decrement `availableSeats` (`{ availableSeats: { $gte: quantity } }`), preventing double booking and overselling.
- **Cached Mongoose Connection for Serverless:** `src/config/db.js` caches the active connection (`readyState === 1`) and `src/app.js` ensures `connectDB()` resolves before any route executes on Vercel Serverless.
