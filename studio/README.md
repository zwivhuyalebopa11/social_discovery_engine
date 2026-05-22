# 🇿🇦 Simple Influence SA

The specialist search engine for South African influencer marketing. Discover talent based on verified local performance, powered by real-time ingestion and AI-driven analytics.

## 🚀 Overview

Simple Influence SA bridge the gap between brands and creators in the South African market. It provides a robust search experience, campaign management dashboard, and AI-powered performance predictions.

## ✨ Key Features

- **🔍 Smart Influencer Search**: Real-time social media search powered by **Firecrawl**, specifically optimized for Instagram (via Picuki), TikTok, and YouTube.
- **⚡ High-Performance Caching**: **Redis**-backed caching layer ensures sub-second responses for repeated search queries.
- **🗄️ Permanent Data Archival**: Automatic **PostgreSQL** UPSERT logic stores and updates discovered influencer profiles, preventing duplicates and building a local talent database.
- **🤖 AI Campaign Strategist**: Built-in AI to help generate fresh campaign angles and marketing strategies.
- **📊 Engagement Prediction**: AI-powered engagement forecasting for influencer bids to help marketers maximize ROI.
- **🔐 Role-Based Authentication**: Dedicated workflows for both **Marketers** and **Creators**.

## 🛠️ Tech Stack

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router, Turbopack)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/), [Shadcn UI](https://ui.shadcn.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Database**: [PostgreSQL](https://www.postgresql.org/) (pg)
- **Cache**: [Redis](https://redis.io/) (ioredis)
- **Scraping**: [Firecrawl](https://www.firecrawl.dev/)
- **AI**: [Google Genkit](https://firebase.google.com/docs/genkit)

## 🛠️ Getting Started

### 1. Prerequisites

- Node.js 18+ 
- PostgreSQL 
- Redis
- Firecrawl API Key

### 2. Environment Setup

Create a `.env.local` file in the root directory and add the following:

```env
# Database
DATABASE_URL=postgres://user:password@localhost:5432/social_discovery

# Cache
REDIS_URL=redis://localhost:6379

# Services
FIRECRAWL_API_KEY=your_firecrawl_key_here
firecrawl https://example.com --json

### 3. Installation

```bash
npm install
```

### 4. Database Migration

Initialize your database schema:

```bash
npm run migrate
```

### 5. Start Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:9002`.

## 📂 Project Structure

- `src/app`: Next.js pages and API routes.
- `src/components`: React components (UI components, layout, search).
- `src/lib`: Shared utilities, database clients (Redis, Postgres), and type definitions.
- `src/server`: Backend logic and services (Search engine, scraping logic).
- `src/sql`: SQL schema definitions.
- `src/scripts`: Maintenance and migration scripts.

## 📜 Available Scripts

- `npm run dev`: Starts the development server with Turbopack.
- `npm run migrate`: Runs the database migration script to synchronize schema.
- `npm run build`: Build the application for production.
- `npm run lint`: Run ESLint to check for code quality.

## 📄 License

This project is private and proprietary.
