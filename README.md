# Ticket tracker

A small ticket tracker in three layers: a MongoDB collection, an Express API and one React page.

On the page you can add a ticket, filter the list by status, and move a ticket from Open to In progress to Done.

## What you need

- Node.js 20.19 or newer on the 20 line, or 22.12 or newer (built and tested on 26.14)
- Docker Desktop, to run MongoDB

## Set up and run

You need two terminals: one for the API and one for the page.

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

3. Install and start the API, still in `server`:

   ```
   npm install
   npm start
   ```

   It prints `API listening on http://localhost:3000` once it has connected to MongoDB.

4. In the second terminal, install and start the page:

   ```
   cd client
   npm install
   npm run dev
   ```

5. Open http://localhost:5173.

The page reaches the API through the Vite dev server, which forwards `/tickets` to `http://localhost:3000`. If you change `PORT` in `server/.env`, change the address in `client/vite.config.js` to match.

To stop MongoDB afterwards, run `docker compose down`. The tickets stay in the volume. Add `-v` to delete them too.

## Check that it works

With MongoDB, the API and the page running:

1. Click Add with the title empty. The form shows "Title is required" and nothing is added.
2. Add a ticket with a title of 3 to 80 characters. It appears at the top of the list as Open.
3. Add a second ticket, then click "Move to In progress" on one of them.
4. Click the Open filter. Only the ticket that is still open is listed.
5. Click All, then move a ticket on until it is Done. A Done ticket has no move button.
6. Refresh the browser. Both tickets are still there with the same statuses.
7. Stop the API with Ctrl+C in its terminal, then click Add or a filter. The page shows a message saying the server is not responding. The list and anything typed in the form stay as they were. Start the API again and click "Try again".

## API

Errors come back as JSON in the form `{ "message": "..." }`.

| Route | What it does | Errors |
| --- | --- | --- |
| `POST /tickets` | Creates a ticket from `{ "title", "description" }`. Returns it with status 201. | 400 if the title is missing, shorter than 3 characters or longer than 80; 409 if a ticket with the same title already exists (ignoring case and surrounding spaces) |
| `GET /tickets` | Lists all tickets, newest first. Add `?status=open`, `in_progress` or `done` to filter. | 400 for any other status |
| `PATCH /tickets/:id/status` | Sets the status from `{ "status" }`. Returns the updated ticket. | 400 for an unknown status, 404 if no ticket has that id |

A ticket looks like this:

```json
{
  "_id": "6b1c09c9efd31ce829b8c392",
  "title": "Fix login page",
  "description": "Button does nothing",
  "status": "open",
  "createdAt": "2026-12-11T14:33:45.089Z"
}
```

`description` is optional. `status` starts as `open` and `createdAt` is filled in by the database layer.

## Layout

```
docker-compose.yml      MongoDB for local use
server/
  .env.example          copy to .env
  src/index.js          loads .env, connects to MongoDB, starts the API
  src/app.js            Express app and error handling
  src/db.js             MongoDB connection
  src/models/ticket.js  ticket fields and rules
  src/routes/tickets.js the three routes
client/
  vite.config.js        dev server, forwards /tickets to the API
  src/App.jsx           the page: form, filter and list
  src/api.js            calls to the API
  src/App.css           styles
plan.svg                the build plan
```
