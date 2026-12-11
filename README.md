# Ticket tracker

A small ticket tracker in three layers: a MongoDB collection, an Express API and one React page.

## What you need

- Node.js 20 or newer
- Docker Desktop, to run MongoDB

## Set up

1. Start MongoDB. From the project folder:

   ```
   docker compose up -d
   ```

   This runs MongoDB on `127.0.0.1:27017` and keeps its data in a Docker volume, so tickets survive a restart.

2. Give the API its connection string. Copy the example file:

   ```
   cd server
   cp .env.example .env
   ```

   `server/.env` holds `MONGODB_URI`, the MongoDB connection string, and `PORT`. The values in the example match the Docker set-up above, so no edits are needed. To use a different MongoDB, change `MONGODB_URI`. The `.env` file is not committed.

3. Install and start the API:

   ```
   npm install
   npm start
   ```

   It prints `API listening on http://localhost:3000` once it has connected to MongoDB.
