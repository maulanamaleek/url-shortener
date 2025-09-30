# URL Shortener

A high-performance URL shortener service built with Node.js, TypeScript, Express, PostgreSQL, Redis, and RabbitMQ. This service provides URL shortening capabilities with caching, message queuing, and analytics tracking.

## Features

- 🔗 **URL Shortening**: Convert long URLs into short, shareable links
- 🎯 **Custom Short Codes**: Support for custom short codes
- ⚡ **Redis Caching**: Fast URL retrieval with LFU cache eviction
- 📊 **Analytics**: Track URL access events via RabbitMQ
- 🚀 **High Performance**: Built with TypeScript and Express
- 🔄 **Message Queuing**: Asynchronous event processing with RabbitMQ
- 💾 **PostgreSQL**: Reliable data persistence

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL
- **Cache**: Redis (with LFU eviction policy)
- **Message Queue**: RabbitMQ

## Prerequisites

Before running this application, make sure you have the following installed:

- Node.js (v16 or higher)
- PostgreSQL
- Redis
- RabbitMQ
- npm or yarn

### Installing Dependencies (macOS with Homebrew)

```bash
# Install PostgreSQL
brew install postgresql
brew services start postgresql

# Install Redis
brew install redis
brew services start redis

# Install RabbitMQ
brew install rabbitmq
brew services start rabbitmq
```

## Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd url-shortener
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` with configuration:

4. **Set up the database**

   ```sql
   -- Connect to PostgreSQL and create the database
   CREATE DATABASE url_shortener;
   ```

5. **Run database migrations**

   ```bash
   npm run migrate
   ```

## Usage

### Development Mode

```bash
npm run dev
```

### Production Mode

```bash
npm run build
npm start
```

The server will start on `http://localhost:8000`

## API Endpoints

### 1. Shorten URL

**POST** `/shorten`

Create a short URL from a long URL.

**Request Body:**

```json
{
  "originalUrl": "https://example.com/very/long/url",
  "customCode": "optional-custom-code"
}
```

**Response:**

```json
{
  "shortId": "abc123",
  "originalUrl": "https://example.com/very/long/url",
  "shortUrl": "http://localhost:8000/abc123"
}
```

**Example:**

```bash
curl -X POST http://localhost:8000/shorten \
  -H "Content-Type: application/json" \
  -d '{"originalUrl": "https://github.com"}'
```

### 2. Redirect to Original URL

**GET** `/:id`

Redirect to the original URL using the short ID.

**Example:**

```bash
curl -L http://localhost:8000/abc123
```

This will redirect to the original URL and increment the access count.

## Architecture

### Project Structure

```
url-shortener/
├── config/
│   ├── db.ts          # PostgreSQL connection
│   ├── redis.ts       # Redis client configuration
│   └── rabbitmq.ts    # RabbitMQ connection
├── lib/
│   ├── shortId.ts     # Short ID generation
│   ├── redisManager.ts # Redis cache operations
│   ├── simpleQueue.ts  # RabbitMQ queue operations
│   └── messageConsumer.ts # Message processing
├── routes/
│   └── index.ts       # API route definitions
├── index.ts           # Application entry point
└── package.json
```

### Data Flow

1. **URL Shortening**:

   - User submits long URL
   - Generate unique short ID
   - Store in PostgreSQL
   - Cache in Redis
   - Publish event to RabbitMQ
   - Return short URL

2. **URL Access**:
   - User visits short URL
   - Check Redis cache first
   - If not cached, query PostgreSQL
   - Update cache
   - Increment access count
   - Publish access event to RabbitMQ
   - Redirect to original URL

### Caching Strategy

- **Redis LFU Eviction**: Automatically removes least frequently used entries
- **Cache-First**: Always check cache before database
- **Write-Through**: Update cache when writing to database

### Message Queue Events

- **URL Shortened**: Triggered when a new URL is shortened
- **URL Accessed**: Triggered when a short URL is accessed
- **Analytics Processing**: Asynchronous processing of access events

## Configuration

### Redis Configuration

The application uses Redis with LFU (Least Frequently Used) eviction policy:

- `maxmemory`: 100mb
- `maxmemory-policy`: allkeys-lfu

### RabbitMQ Configuration

- **Exchange**: `url_events` (direct)
- **Queue**: `url_queue`
- **Message Types**: `url_shortened`, `url_accessed`

## Scripts

- `npm run dev` - Start development server with nodemon
- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Start production server
- `npm run test-api` - Run API tests with Artillery

## Error Handling

The application includes graceful error handling for:

- Database connection failures
- Redis connection issues
- RabbitMQ connection problems
- Invalid URL formats
- Duplicate custom codes

## Performance Features

- **Connection Pooling**: PostgreSQL connection pooling
- **Redis Caching**: Sub-millisecond URL lookups
- **Asynchronous Processing**: Non-blocking message queue operations
- **Graceful Degradation**: Continues operation even if Redis/RabbitMQ are unavailable
