# SwiftParcel: Courier Booking & Tracking System
ITUE301 Open-Book Practical, Set A. React (Vite) + Express + MongoDB (Mongoose).

## MongoDB setup
Use a local MongoDB server or a MongoDB Atlas cluster, and put its connection string in `backend/.env`.

## Run the backend
```
cd backend
npm install
cp .env.example .env      # set MONGO_URI, JWT_SECRET, PORT
npm run seed              # 4 hubs, one not operational
npm start                 # or: node server.js
```
`npm test` runs the API tests (needs MongoDB; uses a separate `swiftparcel_test` database).

**Agent account:** register normally, then in Compass/Atlas set that document's `role` to `agent`
in the `Customer` collection, and log in again.

## Run the frontend
```
cd frontend
npm install
cp .env.example .env      # VITE_API_URL
npm run dev               # http://localhost:5173
npm run build && npm run preview   # production build, http://localhost:4173
```

## API (/api/v1)
| Method | Endpoint | Access |
|---|---|---|
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| GET | /hubs | Public (cached) |
| PATCH | /hubs/:id | Agent |
| POST | /parcels | Customer |
| GET | /parcels/my | Customer |
| PATCH | /parcels/:id/cancel | Owner only |
| PATCH | /parcels/:id/status | Agent (body: `{ "status": "in-transit" }`) |

## Richardson Maturity Model
**Level 2:** resources have their own URIs, and HTTP verbs (GET/POST/PATCH) and status codes carry meaning.
It is not Level 3 because responses contain no hypermedia links (HATEOAS).

## Task 2: bundle size (`npm run build`)
| Build | Main JS bundle | Separate AgentPanel chunk |
|---|---|---|
| Before lazy loading (static import) | 271.41 kB (86.17 kB gzip) | none |
| After `React.lazy` | 272.53 kB (86.72 kB gzip) | 0.75 kB (0.39 kB gzip) |

The main bundle grew by 1.12 kB: the small placeholder panel (0.75 kB) is smaller than the code needed to load it
lazily. The gain is that AgentPanel code is fetched only on `/agent`, which pays off as the panel grows.

## UI design
Dark theme with flat, square components, monospace labels, an animated particle globe on the login page and an
animated dash-field banner on each page header. Both are drawn on a `<canvas>` with `requestAnimationFrame`
(`frontend/src/utils/useCanvas.js`) and stop moving when the OS asks for reduced motion.

## Task 5: GET /hubs response time (Postman)
| Request | 1 | 2 | 3 | Average |
|---|---|---|---|---|
| MISS (MongoDB) | TODO | TODO | TODO | TODO |
| HIT (cache) | TODO | TODO | TODO | TODO |

Interpretation: TODO

## Task 5: scaling to 3 instances
Each instance has its own node-cache, so a hub toggle clears only one cache and the other two serve stale hubs
for up to 60 s; replace it with a shared cache such as Redis. The EventEmitter lives inside one process, so a
pending notification is lost if that instance restarts and no other instance can take it over; replace it with a
durable message queue (RabbitMQ or BullMQ on Redis) read by worker processes. Both changes move state out of the
API process, making the service stateless: any instance can handle any request (JWT already needs no session).
