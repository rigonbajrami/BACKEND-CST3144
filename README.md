# After School Classes - Backend

Express.js REST API for the After School Classes application.

## Features

- GET / - API info
- GET /health - Health check
- GET /lessons - Retrieve all lessons
- GET /search - Search lessons by query
- POST /orders - Create new order
- PUT /lessons/:id - Update lesson attributes
- POST /auth/register - Register new user
- POST /auth/login - Login user

## Setup

1. Install dependencies: `npm install`
2. Create `.env` file from `env.example`
3. Seed database: `npm run seed`
4. Start server: `npm start`

## Technologies

- Node.js
- Express.js
- MongoDB Atlas
- Native MongoDB Driver

