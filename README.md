# AI Notes Enterprise

AI Notes Enterprise is a full-stack note management application with OpenAI-powered note generation, semantic search, Retrieval-Augmented Generation (RAG), and an AI agent that can work with a user's saved notes.

The project is built with a React + TypeScript frontend and a Node.js + Express + TypeScript backend. MongoDB stores application data, Redis provides the cache/service dependency, and OpenAI powers the AI and embedding workflows.

## Project Demo

## 🎥 Project Demo

- **Video 1:** [Watch Demo](https://www.loom.com/share/83ddb20623df4ca59c259bed7bdf4a8c)
- **Video 2:** [Watch Demo](https://www.loom.com/share/a24b10cb4562429fab4cf326c9d6f842)

## Features

### Notes Management
- Create, view, update, and delete notes.
- Organize notes using categories and tags.
- Mark notes as favorites.
- Keep notes associated with their owner.

### Authentication & Security
- User registration and login.
- JWT access-token and refresh-token authentication.
- Google OAuth 2.0 login.
- Authenticated, user-scoped note and AI routes.
- Request validation, centralized error handling, and AI rate limiting.

### AI Capabilities
- Generate structured note content from a prompt using the OpenAI API.
- Ask questions about saved notes using Retrieval-Augmented Generation (RAG).
- Generate embeddings for note content and user queries.
- Retrieve relevant note chunks through MongoDB Atlas Vector Search and semantic similarity.
- Return source-note information with RAG answers.
- Maintain AI conversation history.

### AI Agent
- Tool-based agent for interacting with the user's notes.
- Available tools: search notes, retrieve a note, create a note, update a note, and delete a note.
- Tool access is classified by risk level.
- Update and delete workflows include confirmation safeguards.
- Agent runs record tool calls, execution status, duration, token usage, and estimated model cost.
- Agent analytics summarize runs and tool usage.

### Application & Operations
- Responsive React frontend.
- RESTful API architecture.
- Redis integration.
- Health endpoint reports MongoDB and Redis dependency status.
- Docker Compose setup for frontend, backend, and Redis.
- GitHub Actions / AWS EC2 deployment workflow is included in the repository.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, Axios, React Router |
| Backend | Node.js, Express 5, TypeScript |
| Database | MongoDB, Mongoose |
| Cache / Service | Redis |
| AI | OpenAI API, Responses API, Embeddings |
| Retrieval | RAG, vector embeddings, MongoDB Atlas Vector Search |
| Authentication | JWT access & refresh tokens, Google OAuth 2.0 |
| Validation | Zod |
| Deployment | Docker, Docker Compose, AWS EC2, GitHub Actions |

## Project Structure

```text
ai-notes-enterprise/
├── client/                     # React + TypeScript frontend
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   ├── package.json
│   └── vite.config.ts
│
├── server/                     # Express + TypeScript backend
│   ├── src/
│   │   ├── ai/                 # Agent tools, guardrails and AI helpers
│   │   ├── config/             # Database, Redis, OpenAI and OAuth config
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/           # Notes, RAG, embeddings and agent services
│   │   └── ...
│   ├── package.json
│   └── .env.example
│
├── docker-compose.yml
├── .github/workflows/          # CI/CD workflow(s)
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 22 or later (the Dockerfiles use Node.js 22).
- npm.
- MongoDB connection string. For semantic retrieval, configure the required MongoDB Atlas Vector Search index for the note-chunk embeddings.
- Redis.
- OpenAI API key.
- Google OAuth credentials if Google login is to be enabled.

### 1. Clone the repository

```bash
git clone https://github.com/PriyankaChauhan06/ai-notes-enterprise.git
cd ai-notes-enterprise
```

### 2. Configure the backend

```bash
cd server
cp .env.example .env
npm install
```

Update `server/.env` with your own configuration values:

```env
NODE_ENV=local
PORT=5000
CLIENT_URL=http://localhost:5173 || http://13.126.123.238

MONGODB_URI=your_mongodb_connection_string

HASH_PWD=your_hash_password

JWT_ACCESS_SECRET=your_access_secret
JWT_ACCESS_EXPIRES_IN=60m
JWT_REFRESH_SECRET=your_refresh_secret
JWT_REFRESH_EXPIRES_IN=your_refresh_token_expiry

REDIS_URL=redis://localhost:6379

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback

MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=your_email@gmail.com
MAIL_PASSWORD=your_email_app_password

OPENAI_API_KEY=your_openai_api_key
AI_MODEL=gpt-5-mini
OPEN_AI_MODEL=your_embedding_model

RAG_MIN_SCORE=0.75
```

Use model names supported by your OpenAI account and the project's model-pricing configuration. Never commit real `.env` files, API keys, passwords, OAuth secrets, or database credentials.

### 3. Configure the frontend

```bash
cd ../client
npm install
```

Create `client/.env` and configure the frontend values:

```env
VITE_API_URL=http://localhost:5000/api/health || http://13.126.123.238/api/health
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

Only expose values intended for the browser through `VITE_` variables. Never put private API keys or server secrets in frontend environment variables.

### 4. Start Redis

If Redis is installed locally, start the Redis service. Alternatively, from the project root:

```bash
docker compose up -d redis
```

### 5. Run the application

In one terminal, start the backend:

```bash
cd server
npm run dev
```

In another terminal, start the frontend:

```bash
cd client
npm run dev
```

The Vite development server prints the local frontend URL (typically `http://localhost:5173 || http://13.126.123.238`). The backend listens on the configured `PORT` (typically `5000`).

## Docker Compose

The repository includes a Docker Compose configuration for Redis, backend, and frontend. It expects the backend environment file at `server/.env.docker`.

Configure that file with your own production/deployment environment values before starting the stack:

```bash
docker compose up -d --build
```

Do not commit `server/.env.docker` or other files containing secrets.

## API Overview

The API routes are mounted under `/api`. Protected endpoints require authentication.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Get the authenticated user |
| POST | `/api/auth/refresh` | Refresh authentication tokens |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/auth/google` | Start Google OAuth flow |
| POST | `/api/note/create` | Create a note |
| GET | `/api/note/fetchAll` | Get the user's notes |
| GET | `/api/note/fetch/:id` | Get a note by ID |
| GET | `/api/note/fetchAll/category` | Get note categories |
| PATCH | `/api/note/update/:id` | Update a note |
| DELETE | `/api/note/delete/:id` | Delete a note |
| POST | `/api/ai/generate` | Generate AI content and a structured note |
| POST | `/api/ai/ask` | Ask a question using RAG over saved notes |
| POST | `/api/ai/agent` | Run the note-management AI agent |
| POST | `/api/ai/agent/stream` | Run the streaming agent endpoint |
| GET | `/api/ai/history` | Get AI conversation history |
| GET | `/api/ai/analytics` | Get agent analytics |
| GET | `/api/ai/runs` | Get recent agent runs |
| POST | `/api/search/semantic` | Perform semantic note search |
| GET | `/api/health` | Check MongoDB and Redis health |

Request and response schemas are defined in the backend validation and controller layers. Refer to those files for exact payload formats.

## Testing & Build

Run the backend tests and TypeScript build:

```bash
cd server
npm test
npm run build
```

Run the frontend tests, lint, and production build:

```bash
cd client
npm test
npm run lint
npm run build
```

## Deployment

The repository contains Docker and GitHub Actions deployment configuration for an AWS EC2-based deployment workflow. Review the workflow files under `.github/workflows/` and configure the required GitHub and AWS settings for your own environment before deploying.

## Author

**Priyanka Chauhan**

GitHub: [@PriyankaChauhan06](https://github.com/PriyankaChauhan06)

Project Repository: [AI Notes Enterprise](https://github.com/PriyankaChauhan06/ai-notes-enterprise)
