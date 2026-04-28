# ClaraOP Backend — Node.js / Express / MongoDB

This is a self-hosted backend that replaces the Base44 BaaS platform. It provides all the APIs the ClaraOP frontend needs.

## What's Included

| Base44 Feature | Replaced By |
|---|---|
| Entity CRUD (Campaign, Invoice, etc.) | Express REST routes + MongoDB/Mongoose |
| Authentication (login, signup, me) | JWT + bcrypt |
| File Upload (UploadFile) | Multer (local disk storage) |
| LLM Integration (InvokeLLM) | OpenAI API (gpt-4o-mini) |
| Email Sending (SendEmail) | Nodemailer (SMTP) |
| Google OAuth (Gmail connect) | Express routes replicating all Deno functions |
| Gmail Email Fetching | Gmail API integration |
| Cron Jobs (Gmail scan) | node-cron (every 15 min) |
| Serverless Functions | All converted to Express routes |

## Prerequisites

- **Node.js** 18+
- **MongoDB** (local or Atlas)
- **OpenAI API key** (for AI assistant & email parsing)
- **Google OAuth credentials** (for Gmail integration — optional)
- **SMTP credentials** (for sending emails — optional)

## Setup

### 1. Install dependencies

```bash
cd backend
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and fill in your values:

```
MONGO_URI=mongodb://localhost:27017/claraop
JWT_SECRET=your_random_secret_string_here
PORT=3001
FRONTEND_URL=http://localhost:5173

# Optional — for AI features
OPENAI_API_KEY=sk-...

# Optional — for Gmail integration
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
OAUTH_REDIRECT_URI=http://localhost:3001/api/gmail/oauth/callback

# Optional — for email sending
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

### 3. Start MongoDB

```bash
# If using local MongoDB:
mongod

# Or use Docker:
docker run -d -p 27017:27017 --name claraop-mongo mongo:7
```

### 4. Run the backend

```bash
npm run dev    # Development with auto-reload
npm start      # Production
```

Server starts at `http://localhost:3001`.

## API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/auth/users` | List all users |

### Entity CRUD (same pattern for all entities)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/{entity}` | List all (owner-scoped) |
| POST | `/api/{entity}/filter` | Filter with body |
| GET | `/api/{entity}/:id` | Get by ID |
| POST | `/api/{entity}` | Create |
| PUT | `/api/{entity}/:id` | Update |
| DELETE | `/api/{entity}/:id` | Delete |

Entity endpoints: `campaigns`, `deliverables`, `invoices`, `invoice-templates`, `brands`, `payments`, `creators`, `contracts`, `rights-ledger`, `proof-packets`, `org-profiles`, `org-settings`, `connected-accounts`, `email-intake`, `parsed-drafts`, `app-events`, `marketplace-interest`

### Integrations
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/upload` | Upload file (multipart) |
| POST | `/api/integrations/invoke-llm` | Call OpenAI |
| POST | `/api/email/send` | Send email via SMTP |

### Gmail OAuth
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/gmail/oauth/config` | Get OAuth client ID & redirect URI |
| POST | `/api/gmail/oauth/sign-state` | Sign JWT state token |
| GET | `/api/gmail/oauth/callback` | Google OAuth callback |
| POST | `/api/gmail/oauth/process` | Process OAuth code exchange |
| POST | `/api/gmail/oauth/fetch-emails` | Fetch emails from Gmail |

## Connecting the Frontend

To make the frontend use this backend instead of Base44, you need to replace the Base44 SDK imports in the frontend code. The file `api-client.js` in this folder provides drop-in replacements for all Base44 SDK calls.

### What needs to change in the frontend:

1. **Replace `@/api/base44Client.js`** — use `api-client.js` instead
2. **Replace `@/entities/*` imports** — import from `api-client.js`
3. **Replace `@/integrations/Core` imports** — import from `api-client.js`
4. **Replace `@/functions/*` imports** — import from `api-client.js`
5. **Replace `base44.auth.*` calls** — use `auth.*` from `api-client.js`
6. **Replace `base44.integrations.Core.*` calls** — use direct imports from `api-client.js`
7. **Add a Login page** — Base44 handled login UI; you'll need your own

### Example migration:

**Before (Base44):**
```js
import { Campaign } from "@/entities/Campaign";
import { base44 } from "@/api/base44Client";
const campaigns = await Campaign.filter({ created_by: user.email });
const response = await base44.integrations.Core.InvokeLLM({ prompt });
```

**After (Node.js backend):**
```js
import { Campaign, InvokeLLM } from "@/api/api-client";
const campaigns = await Campaign.filter({ created_by: user.email });
const response = await InvokeLLM({ prompt });
```
