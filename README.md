# Bucks 💸

A full-stack expense-splitting app (Splitwise-style). Create groups, log shared expenses, see who owes whom, and settle up with the **minimum number of payments** using a greedy debt-simplification algorithm.

## Features

- **Authentication**: sign up / log in with JWT, protected routes on both backend and frontend
- **Groups**: create groups, add members by email, remove members (creator-only), delete groups
- **Expenses**: add expenses with an equal split across selected members, rounding handled so splits always sum exactly to the total
- **Balances**: per-member net balance plus pairwise "who owes whom", with opposite debts netted against each other
- **Debt simplification**: reduces a group's debts to the fewest transactions needed to settle everyone
- **Settlements**: record full or partial repayments; balances recalculate instantly
- **Delete support**: remove mistaken expenses and settlements (permission-checked on the backend)
- **Activity feed**: one chronological timeline of expenses and settlements per group

## Tech Stack

| Layer     | Tech                              |
| --------- | --------------------------------- |
| Frontend  | React (Vite), React Router, Axios |
| Backend   | Node.js, Express                  |
| Database  | PostgreSQL                        |
| ORM       | Prisma                            |
| Auth      | JWT, bcrypt                       |

## How It Works

**Balances are derived, never stored.** Nothing in the database says "Bob owes Alice". Every time balances are requested they are recomputed from the raw records:

```
netBalance = totalPaid - totalOwed + settlementsReceived - settlementsPaid
```

This means deleting an expense or settlement automatically corrects every balance, with no undo logic needed.

**Debt simplification** (two-pointer greedy):

1. Split members into creditors (positive balance) and debtors (negative balance)
2. Repeatedly match the largest debtor with the largest creditor, transferring `min(|debt|, credit)`
3. Each step fully settles at least one person, so `n` people need at most `n - 1` payments

Both the balance calculation and the simplification are pure functions (data in, data out) so they can be unit tested in isolation.

## Data Model

```
users              id, name, email (unique), passwordHash, createdAt
groups             id, name, createdBy, createdAt
group_members      id, groupId, userId, joinedAt        -- unique (groupId, userId)
expenses           id, groupId, description, amount, paidBy, createdAt
expense_splits     id, expenseId, userId, amountOwed
settlements        id, groupId, paidBy, paidTo, amount, createdAt
```

## API Overview

All routes except signup/login require `Authorization: Bearer <token>`.

| Method | Route                          | Description                                  |
| ------ | ------------------------------ | -------------------------------------------- |
| POST   | `/auth/signup`                 | Create account, returns JWT                  |
| POST   | `/auth/login`                  | Log in, returns JWT                          |
| GET    | `/auth/me`                     | Current user                                 |
| POST   | `/groups`                      | Create group (creator auto-added as member)  |
| GET    | `/groups`                      | Groups the current user belongs to           |
| GET    | `/groups/:id`                  | Group details and members                    |
| DELETE | `/groups/:id`                  | Delete group                                 |
| POST   | `/groups/:id/members`          | Add member by email                          |
| DELETE | `/groups/:id/members/:userId`  | Remove member                                |
| POST   | `/groups/:id/expenses`         | Add expense                                  |
| GET    | `/groups/:id/expenses`         | List expenses with splits                    |
| DELETE | `/expenses/:id`                | Delete expense                               |
| GET    | `/groups/:id/balances`         | Net balances and pairwise debts              |
| GET    | `/groups/:id/settle-up`        | Simplified settlement plan                   |
| POST   | `/groups/:id/settlements`      | Record a settlement                          |
| GET    | `/groups/:id/settlements`      | Settlement history                           |
| DELETE | `/settlements/:id`             | Delete a settlement                          |
| GET    | `/groups/:id/activity`         | Unified expense + settlement feed            |

> Adjust this table to match your actual route paths.

## Project Structure

```
Bucks/
├── frontend/       # React (Vite) app
├── routers/        # Express route handlers
├── middleware/     # Auth middleware (JWT verification)
├── lib/            # Shared helpers (Prisma client, balance + simplification logic)
├── prisma/         # Prisma schema and migrations
├── prisma.config.ts
└── index.js        # Express server entry point
```

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL running locally (or a hosted instance)

### Backend

```bash
# from the repo root
npm install

# create a .env file
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/bucks"
JWT_SECRET="replace-with-a-long-random-string"
PORT=3000

# apply the schema and generate the Prisma client
npx prisma migrate dev

# start the server
node index.js
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on Vite's default port (`5173`). Make sure the API base URL in the frontend's Axios instance points to your backend.

## Roadmap

- [ ] Logout
- [ ] Extra split types: exact amounts, percentages, shares
- [ ] Edit expense
- [ ] Empty, loading and error states
- [ ] Unit tests for `calculateBalances` and `simplifyDebts`
- [ ] Dockerize (Dockerfile + docker-compose for app and Postgres)
- [ ] CI with GitHub Actions (lint and tests on every push)
- [ ] Deployment

## Author

Built by [Manya Joshi](https://github.com/mayaaa006).
