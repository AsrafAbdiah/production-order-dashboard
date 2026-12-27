# Production Order Dashboard

A small ERP module where manufacturing managers view, create and update production orders. It has a Vue 3 dashboard, a Node.js REST API and a SQLite database.

![The dashboard, with totals for open orders above a dense table of orders, their status, due date and priority](docs/dashboard.jpg)

**Contents:** [Why it matters](#why-it-matters) · [Run it locally](#run-it-locally) · [API](#api) · [Architecture](#architecture) · [Technical choices](#technical-choices) · [Scalability](#scalability) · [Testing](#testing) · [Assumptions](#assumptions) · [Known limitations](#known-limitations) · [AI Usage Log](#ai-usage-log)

## Why it matters

Factory managers can lose hours to small jobs that need no expertise: asking around to find out where an order is, typing the same details into several spreadsheets, and comparing dates and quantities to decide what to make next. Problems also surface late, sometimes only when a customer complains. This dashboard keeps every order in one shared place, shows its status, marks late orders in red and scores each open order by urgency and size, so managers can see at a glance what needs attention. That is a first step towards SuDu AI's goal of automating 80% of routine operations, because software can only take over work that is recorded in one place and in a consistent way. From here, confirmed sales could become production orders without retyping, machines could report their own progress, and the system could suggest what to make next and warn the right person before an order is late. People would keep the decisions that need judgement: choosing between two urgent customers, confirming that an order is really finished, and handling breakdowns or special requests.

## Run it locally

You need [Node.js](https://nodejs.org) 22.12 or newer. There is no database to install and nothing to configure. `npm ci` may mention audit issues, which are explained under [Known limitations](#known-limitations).

**1. Start the API** in one terminal:

```sh
cd backend
npm ci
npm start
```

The first start creates the database and adds sample orders. The API runs on http://localhost:3000.

**2. Start the dashboard** in a second terminal:

```sh
cd frontend
npm ci
npm run dev
```

**3. Open http://localhost:5173** and choose **Log in with the demo account**, or type its details:

| Username | Password |
|---|---|
| `manager` | `demo-manager-2026` |

To start again with fresh sample data, stop the API, delete `backend/data` and start it again.

### Other commands

| Command | Folder | What it does |
|---|---|---|
| `npm test` | either | Runs the tests |
| `npm run dev` | `backend` | Runs the API and restarts it when code changes |
| `npm run benchmark` | `backend` | Measures the dashboard's requests with 100,000 orders |
| `npm run build` | `frontend` | Builds the dashboard for production |

### Settings

Every setting has a local default. To change one, copy [backend/.env.example](backend/.env.example) to `backend/.env`, or [frontend/.env.example](frontend/.env.example) to `frontend/.env.local`. The example files explain each value.

With `NODE_ENV=production`, two things change:

- The API refuses to start without a `JWT_SECRET` of at least 32 characters.
- The sample data and public demo account are off unless `SEED_DEMO_DATA=true`.

Production builds of the dashboard hide the one-click demo login unless `VITE_SHOW_DEMO_LOGIN=true`.

## API

| Method and path | Purpose | Success |
|---|---|---|
| `POST /api/auth/login` | Exchange a username and password for a token | 200 |
| `GET /api/orders` | List orders: open ones first, then by due date | 200 |
| `GET /api/orders/summary` | Totals for open orders: how many, late, due within 7 days, and units | 200 |
| `POST /api/orders` | Create an order | 201 |
| `PATCH /api/orders/:id` | Change an order's status | 200 |
| `GET /api/health` | Check that the API is running | 200 |

The order endpoints need an `Authorization: Bearer <token>` header. The list accepts:

- `page` and `limit` (20 by default, 100 at most)
- `status`
- `search`, which matches part of a product name or an order ID such as `12` or `PO-0012`

Its response has the orders in `data`. The totals are in `meta`, including `statusCounts` for the numbers on the dashboard's filters.

An order looks like this:

```json
{
  "id": 2,
  "productName": "Steel Bracket SB-14",
  "quantity": 5000,
  "status": "Pending",
  "dueDate": "2027-01-02",
  "createdAt": "2026-12-28T01:00:00.000Z",
  "updatedAt": "2026-12-28T01:00:00.000Z",
  "priorityScore": 90,
  "nextStatuses": ["In Progress"]
}
```

Every error has the same shape. `details` appears only for validation errors.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some of the submitted values are invalid.",
    "details": [{ "field": "quantity", "message": "Quantity must be greater than zero." }]
  }
}
```

| Status | When |
|---|---|
| 400 | The input is invalid |
| 401 | The login failed, or the token is missing or expired |
| 404 | The order or route does not exist |
| 409 | The status change is not allowed, or someone else changed the order first |
| 429 | There were too many failed logins |
| 500 | Something unexpected failed. Details are logged, not sent to the client |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    Components[Vue components] --> Stores[Pinia stores] --> Client[API client]
  end
  subgraph API[Express API]
    Middleware[Middleware<br/>login check, validation] --> Controllers[Controllers<br/>HTTP]
    Controllers --> Services[Services<br/>business rules]
    Services --> Repositories[Repositories<br/>queries]
  end
  Client -->|JSON over HTTP| Middleware
  Repositories --> Database[(SQLite)]
```

Each backend layer has one job:

- **Middleware** checks the login and validates input before anything else runs.
- **Controllers** translate between HTTP and the services.
- **Services** hold the business rules and know nothing about HTTP or SQL.
- **Repositories** are the only place that knows how data is stored.

The database is described in [backend/db/migrations](backend/db/migrations), and the sample data is in [backend/db/seeds](backend/db/seeds).

### Decisions worth knowing

**Two managers can't silently overwrite each other.** A status update saves only if the order still has the status that was read. If someone else got there first, the API answers 409 and the dashboard reloads the list.

**Status rules live only in the API.** Each order includes `nextStatuses`, and the dashboard shows a button for each one. Changing the workflow does not need matching changes in two places.

**The priority score is calculated when orders are read.** It depends on today's date, so a saved score would be out of date by the next morning.

**The API makes the final decision on input.** The browser catches simple mistakes early, and the API's messages appear beside the matching field.

### Priority score

This is a simple stand-in for an AI feature. It uses fixed rules, not machine learning:

```
score = 60% × urgency + 40% × size

urgency   0 when due in 30 days or more, rising to full when due today
size      rises with quantity, reaching full at 5,000 units
```

A late order skips the formula and always scores 100, so nothing that is still on time can rank above it. Completed orders have no score. The logic is one small function, [priorityScore.js](backend/src/services/priorityScore.js), so a trained model could replace it without changes elsewhere.

## Technical choices

| Choice | Why |
|---|---|
| **Vue 3 and Pinia** | They match the brief. Pinia is Vue's official store library |
| **Vite** | The standard build tool for Vue, with a fast development server |
| **Plain CSS** | One page does not justify a component library |
| **Express 5** | Recommended in the brief. Version 5 passes errors from async code to the error handler by itself |
| **SQLite** (`better-sqlite3`) | Recommended in the brief, and reviewers do not have to install a database |
| **Knex** | Gives versioned migrations and seeds, and also supports PostgreSQL |
| **Zod** | Describes each request once and reports every invalid field together |
| **jsonwebtoken, bcryptjs** | Widely used libraries for tokens and password hashing |
| **helmet, cors, express-rate-limit** | Safe HTTP headers, one allowed website, and a limit on password guessing |
| **dotenv** | Loads local settings from a file |
| **Archivo** (`@fontsource-variable/archivo`) | A readable typeface served with the app, so no request goes to a font service |
| **JavaScript** | Keeps a project of this size quick to read. TypeScript would be worth adding as the team and code grow |

## Scalability

### Already in place

- **Paging:** a request can never return more than 100 orders.
- **Indexes** that match both list queries: all orders with open ones first, and one status by due date.
- **No sessions on the server:** any copy of the API can check a token, so several can run behind a load balancer once they share a database.

`npm run benchmark` sends requests to the real API with 100,000 orders. Median times on a development laptop:

| Request | With indexes | Without |
|---|---|---|
| First page | 7 ms | 30 ms |
| First page, Pending only | 7 ms | 27 ms |
| Last page (4,000) | 9 ms | 121 ms |
| Totals for open orders | 17 ms | 21 ms |
| Search by product name | 65 ms | 27 ms |

The totals add up every open order, so they grow with the amount of open work. They would be the first thing to cache.

Search is the weak spot. It looks for text anywhere in a name, so it has to read every order, and following an index only adds work. That is fine at this size, and the PostgreSQL step below fixes it for larger ones.

These requests run one at a time, so they show query cost, not how many users the API can serve at once.

### What I would do next, in order

1. **Move to PostgreSQL.** SQLite allows one writer at a time and lives on one machine. Queries are limited to the repositories and Knex supports both, but the migrations and tests should then run against PostgreSQL too. Its trigram index would also make search fast.
2. **Run several API copies behind a load balancer**, with the login limit moved from memory to Redis so that they share it.
3. **Store the priority score.** Sorting by priority across pages needs it in the database, refreshed nightly and whenever an order changes.
4. **Cache only if measurements call for it.** Order lists change often and are already fast. Reports and totals are better candidates.
5. **Switch to cursor paging** if people regularly open very deep pages, because each skipped row still costs a little.

### Splitting into services

I would keep this as one application until separate teams or very different loads justify a split. The layers already mark where the cuts would go:

```mermaid
flowchart LR
  Dashboard --> Gateway[API gateway]
  Gateway --> Auth[Auth service]
  Gateway --> Orders[Order service]
  Orders --> OrdersDb[(Orders database)]
  Orders -->|order created, status changed| Broker[[Message broker]]
  Broker --> Priority[Priority or AI service]
  Broker --> Inventory[Inventory service]
  Broker --> Notifications[Notification service]
```

- **Each service owns its data.** Others learn about changes from events, not by reading its tables.
- **Events are saved in the same transaction as the order** (the outbox pattern), so none are lost if the broker is down.
- **Services that receive events must handle duplicates**, since a broker may deliver one twice.
- **Tokens would be signed with a private key.** Services could then check them with a public key, without being able to create them.
- **Logs would share a request ID**, so one action can be followed across services.

## Testing

Run `npm test` in `backend` and in `frontend`.

The aim is to test behaviour through the same entry points that users have, and to replace as little as possible.

| Level | Tools | What it covers |
|---|---|---|
| **API tests** (most of them) | Jest, Supertest | Real HTTP requests through every layer to an in-memory SQLite database: creation, validation, search, paging, totals, status rules, login and errors |
| **Unit tests** | Jest, Vitest | Logic with many edge cases: the priority score, dates and production settings |
| **Dashboard tests** | Vitest, Vue Test Utils | The real components, stores and API client. Only the network is faked |

A few tests guard against problems that are easy to miss: two updates at the same moment, a slow response arriving after a newer one, expired or forged tokens, and errors that leak internal details.

**Not automated:** the whole system running together. That was checked manually in a browser, including keyboard use and phone, tablet and desktop widths. Next I would add a few Playwright tests for the main flow and run everything on each pull request.

## Assumptions

- **Users:** everyone who logs in is a manager with the same rights. There is no sign-up page.
- **Status flow:** an order goes from Pending to In Progress to Completed. It can move back to Pending, but Completed is final, so the dashboard asks for confirmation.
- **Editing:** only the status can change after an order is created, as in the brief. Orders cannot be deleted.
- **Due dates** are calendar days without a time. A new order cannot be due in the past.
- **"Today"** follows the factory's timezone, set to Singapore by default. Servers usually run in UTC, where it can still be the day before.
- **Quantity** is a whole number of units, up to 1,000,000.
- **Order of the list:** managers care most about open work, so completed orders come last.
- **"Due in 7 days"** counts open orders due from today to seven days from now. Late orders are counted separately.
- **Screen size:** managers mostly work at a desk, so large screens show dense rows. Phones and tablets get larger cards and buttons.
- **Priority weights** (60/40, 30 days, 5,000 units) are starting points to agree with real managers.

## Known limitations

- **All late orders score 100**, so the score does not show which one is worse. The list still puts the oldest due date first.
- **"Due In" uses the viewer's date**, while the totals and priority use the factory's. For someone in a distant timezone, they can differ by a day.
- **A token cannot be cancelled early.** It expires after one hour.
- **The token is kept in `sessionStorage`**, which a malicious script on the page could read. A real product should use an `httpOnly` cookie.
- **There is no record of who changed what.** An ERP system would need an audit log.
- **Accessibility was checked by keyboard, markup and contrast**, but not with a screen reader.
- **`npm audit` reports moderate issues in the test tools of both apps.** `npm audit --omit=dev`, which checks only what runs in production, finds none.

## AI Usage Log

I built this with **Claude Code** (model: Claude Opus 5.6). Claude wrote the code, the tests and this README. I chose the scope, the optional features and the design direction, and approved the plan before any code was written.

The prompts in each step are tidied: spelling is corrected, and short replies to Claude's questions are written out in full. My exact words are under [Original prompts](#original-prompts), and [docs/ai-transcript.md](docs/ai-transcript.md) shows them with Claude's replies. The code from each step is in the Git history, where commits written by Claude carry a `Co-Authored-By: Claude` line.

### 1. Planning

**Prompts**

> I got an assessment from a job I applied for. Can you help me with it? Or would you like to see the task first, and tell me whether to do it myself or with your help?

> Here is the pre-interview task. *(with six screenshots of the document)*

**Output:** a review of the task, questions about scope, and a [written plan](docs/ai-transcript.md#prompt-2) covering the technology, structure, API behaviour and build order.

**How I used it:** I answered Claude's questions, chose to include the priority score, JWT login and deployment, and approved the plan without changes. Claude then built the orders API from it: the database, three endpoints, validation, status rules and tests.

### 2. Priority score and login

**Prompt**

> Build the priority score and login.

**Output:** the scoring function, JWT login, password hashing, a limit on failed logins, production safety checks and tests. Claude also pointed out that a late order could score lower than one that was not late, which step 6 fixes.

**How I used it:** accepted as generated.

### 3. Dashboard

**Prompt**

> Start the frontend.

**Output:** the Vue components, Pinia stores, API client, styles and tests. Claude then used the dashboard in a browser and fixed what it found: an unclear message when two people change the same order, misaligned values on phones, and a cramped table on medium screens.

**How I used it:** accepted as generated, then improved in step 5.

### 4. Documentation

**Prompts**

> Write the README.

> Help me with the parts of the README that I need to write.

> Fix the README, especially my prompts.

**Output:** this README, the benchmark script and the exported conversation. Following the README from a fresh clone showed that the backend failed to install on computers without Python, which Claude then fixed.

**How I used it:** for [Why it matters](#why-it-matters), Claude asked what wastes managers' time today, what the system should take over next and what people should still decide. It suggested points for each question, I chose all of them, and Claude wrote the paragraph. I then asked for this log to be made clearer.

### 5. Interface improvements

**Prompts**

> Can you give me the login details?

> Can you fix and improve the UI/UX?

> I want changes to the overall look, the layout, the orders table, and the login and order forms. Make it dense and data-heavy.

> Add the 28 new sample orders to my local data.

**Output:** first, open orders at the top of the list, search, counts on the filters, messages that stay in view and a one-click demo login. Then a full redesign: a compact table with more columns, a strip of totals with a new API endpoint behind it, restyled login and order windows, and more sample orders. Browser checks led to fixes for a table that was too wide on small laptops and misaligned values on phones.

**How I used it:** I reviewed the first version and asked for a denser, ERP-like style. I accepted the second version as generated.

### 6. Late orders first

**Prompts**

> I want to fix the late-order score myself, with your guidance.

> I need a hint.

> I'm still stuck.

> Write it for me.

**Output:** Claude explained two possible rules and recommended giving every late order 100 points. It gave me a code template with blanks, then filled in the blanks when I asked, added a test for orders due today, and checked that the tests fail if the rule is wrong.

**How I used it:** I decided to fix this problem and put the template in place. Claude wrote the final code.

### My own changes

I did not write any of the final code by hand. My part was choosing the scope, the optional features, the design direction and which problems to fix.

### Original prompts

<details>
<summary>Show my prompts exactly as I sent them, in order</summary>

| Step | Exact prompt | Sent in reply to |
|---|---|---|
| 1 | hello bro, i got an assesmwnt from a job that i applied can u help me with the assesment, or u wanna see the task so u can review it wether to let me do it or u can help me with it? | |
| 1 | here the pre task interview | |
| 2 | Build it | "Ready for me to build the priority score and login?" |
| 3 | Start the frontend | |
| 4 | Write the README | |
| 5 | can u provide me the credential for login | |
| 5 | can u fix and enhance the UI/UX | |
| 5 | I want changes | "Does the new design feel right to you?" |
| 5 | Overall look, Layout, Orders table, Login or order form | "What do you want to change in the dashboard?" |
| 5 | Dense and data-heavy | "Which overall style is closest to what you have in mind?" |
| 5 | Add them | "Add the 28 new sample orders to your local data?" |
| 4 | My README parts | "What do you want to do next?" |
| 6 | Change the late-order score | "What do you want to do there?", about the section "My own changes" |
| 6 | I need a hint | "Have you made the late-order change?" |
| 6 | Still stuck | "How did the late-order edit go?" |
| 6 | Write it for me | "How do you want to finish the late-order change?" |
| 4 | can u fix the readme especially in our prompt, the prompt need fixing though haha | |

The answers to Claude's other multiple-choice questions are in the [transcript](docs/ai-transcript.md).

</details>
