# GroupProp Backend

Express.js backend API for the GroupProp Property Investment Management System.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables in `.env`:
   ```
   DATABASE_URL=postgresql://user:password@localhost:5432/grouppropdb
   JWT_SECRET=your_secret_key
   JWT_EXPIRES_IN=7d
   PORT=4000
   ```

3. Start the server:
   ```bash
   npm run dev  # Development
   npm start    # Production
   ```

## API Routes

- `/api/auth` - Authentication routes
- `/api/groups` - Group management routes
- `/api/admin` - Admin operations routes
- `/api/payments` - Payment webhook routes

## Database Models

- User
- Group
- Membership
- Property
- Expense
- Contribution
- SellRequest
- Transaction


