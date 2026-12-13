# Ticket tracker

A small ticket tracker in three layers: a MongoDB collection, an Express API and one React page.

On the page you can add a ticket, filter the list by status, and move a ticket from Open to In progress to Done.

![The ticket list, with tickets in Open, In progress and Done](https://github.com/user-attachments/assets/b74188c4-db06-4665-bfba-e45e59f92b12)

![Adding a ticket with an empty title shows the field error](https://github.com/user-attachments/assets/5264ffb1-390c-4cf2-be82-f36f6dc1cbca)

## Features

- Add a ticket with a title and an optional description.
- The title must be 3 to 80 characters. A bad title comes back as a message under the field.
- A title that is already taken is refused with 409, ignoring case and spaces at the ends.
- List tickets newest first, and filter the list by Open, In progress or Done.
- Move a ticket on with one button: Open to In progress to Done. A Done ticket has no move button.
- The page shows what went wrong: a field error on a bad title, a failure line when a ticket cannot be added or moved, and a "server is not responding" message with a Try again button when the API cannot be reached.

## Tech used

- API: Node.js 20.19+ or 22.12+, with Express 5.3
- Database: MongoDB 8 in Docker, through Mongoose 9.13
- Page: React 19.3, built and served by Vite 8.4
- Wiring: the page fetches /tickets on its own origin and the Vite dev server proxies it to http://localhost:3000; there is no API base URL to configure.

## Architecture

A click in App.jsx calls one function in client/src/api.js: createTicket, listTickets or setTicketStatus. Each is a fetch to /tickets with a JSON body, on the page's own origin. The Vite dev server forwards /tickets to http://localhost:3000 (the proxy in client/vite.config.js), so the browser never calls the API address itself.

The matching route in server/src/routes/tickets.js checks the input first: title and description must be text, and a status must be one of the three. It then reads or writes through the Mongoose model in models/ticket.js, which holds the rules: title required and 3 to 80 characters, status defaulting to open, createdAt filled in. MongoDB stores the document. A create returns the ticket with status 201; the list and the status change return the ticket or array as JSON.

A Mongoose validation error becomes a 400 with the field messages joined into one string. request() in api.js reads the JSON body and throws an ApiError for any non-ok response, carrying the server's message. In App.jsx a 400 on add goes under the title field, and a 400 on a move goes in a failure line above the list. On success the state updates: a new ticket goes to the top of the list when it matches the filter (otherwise a notice says it is hidden), and a moved ticket is replaced, or dropped from the list when it no longer matches the filter.

app.js also has a JSON 404 handler for any path that is not a route, then an error middleware: a body that is not valid JSON comes back as 400 "Request body must be valid JSON", and anything else is logged and returned as 500 "Something went wrong on the server". If the API is down, fetch rejects, api.js throws an ApiError with status 0 and the "server is not responding" message, and the page shows it with a Try again button that re-runs the list.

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

## Working with CodeZero

I used Frigga's CodeZero inside VS Code for three tasks. For each one I checked the result myself rather than taking it as given.

**1. Tracing a click from the form to the database.** I asked it to trace how pressing Add travels from the React form to MongoDB. It gave the path through App.jsx, api.js, the Vite proxy, app.js, the POST route and the Ticket model, with line numbers, and the references were correct. Two things it missed: handleAdd reloads the list when the list is not ready, and createdAt comes from a Mongoose timestamp rather than a default. I corrected both.

**2. Adding a duplicate-title check.** I asked it to reject a duplicate title. It added a case-insensitive check in routes/tickets.js that returns 409, and said it had only run a syntax check. I tested a case it did not mention, "Login bug" with two spaces in the middle, which was accepted as a new ticket with 201. Two identical requests sent at the same moment were both accepted in 21 of 30 tries, so the check does not hold under a race.

**3. An edge case in the PATCH route.** I asked it to find an edge case in the status route. It reported that a ticket can move backwards, Done to In progress, and still returns 200. I called the route with in_progress on a Done ticket, got 200, and the ticket reopened. The finding was right.

What I took from it: the explanation was reliable, the verification was not, and the things worth checking were the ones it did not mention.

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
