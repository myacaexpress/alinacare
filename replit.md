# Alina Care Assistant

## Overview

Alina Care Assistant is an AI-powered care coordination system designed for families managing special needs care. The application monitors Gmail for care-related emails, uses Google's Gemini AI with a large context window to understand care history, and provides SMS alerts through Twilio. The core concept leverages Gemini 2.5 Pro's 1 million token context window to feed the AI complete email history (6-12 months) on every request, eliminating the need for complex retrieval systems.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Routing**: Wouter for client-side navigation
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (light/dark mode support)
- **Design System**: Linear-inspired productivity aesthetic emphasizing information density and clarity

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **API Pattern**: REST API with `/api` prefix for all endpoints
- **Build System**: Vite for frontend bundling, esbuild for server bundling
- **Development**: Hot module replacement via Vite middleware

### Data Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Database**: PostgreSQL (configured via `DATABASE_URL` environment variable)
- **Migrations**: Drizzle Kit with migrations output to `./migrations`

### Key Data Models
- **Emails**: Store complete email content with AI-generated summaries, categories, and urgency levels
- **People**: Care network contacts with roles and organization affiliations
- **Context**: Configurable care context entries (budget, hours, providers, school info)
- **Issues**: Tracked care coordination issues with status management
- **SMS History**: Conversation log with Twilio integration
- **Instructions**: Custom AI behavior rules

### AI Integration
- **Provider**: Google Gemini via Replit AI Integrations
- **Models**: gemini-2.5-flash (fast), gemini-2.5-pro (reasoning), gemini-2.5-flash-image (image generation)
- **Architecture**: Full context window approach - all stored data is assembled and sent with each AI request
- **Batch Processing**: Built-in utilities for concurrent processing with rate limit handling

## External Dependencies

### Required Environment Variables
- `DATABASE_URL`: PostgreSQL connection string (required)
- `AI_INTEGRATIONS_GEMINI_API_KEY`: Replit AI Integrations API key for Gemini access
- `AI_INTEGRATIONS_GEMINI_BASE_URL`: Replit AI Integrations base URL
- `TWILIO_ACCOUNT_SID`: Twilio account identifier (optional, for SMS features)

### Third-Party Services
- **Gmail API**: OAuth 2.0 integration for email monitoring (to be connected)
- **Twilio**: SMS sending and receiving for alerts and commands
- **Google Gemini**: AI processing via Replit AI Integrations service

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`: Database ORM and migrations
- `@google/genai`: Gemini AI client
- `@tanstack/react-query`: Server state management
- `react-hook-form` / `zod`: Form handling and validation
- `wouter`: Lightweight routing
- Full shadcn/ui component set via Radix UI primitives

## Recent Changes (December 2025)

### Database & Backend Implementation
- Created PostgreSQL database with full schema for: users, emails, people, context, instructions, open_issues, sms_history, oauth_tokens, conversations, messages
- Implemented DatabaseStorage class with complete CRUD operations
- Built API routes for all data types: /api/dashboard/stats, /api/emails, /api/people, /api/context, /api/instructions, /api/issues, /api/sms, /api/status

### Frontend Implementation
- Dashboard with stats cards (emails, people, issues, SMS counts) and recent activity feeds
- People directory with full CRUD, search, and priority badges
- Issues tracker with status-based display (Open, Waiting, Resolved)
- Context facts manager for care situation data
- Settings page with system status and AI instructions management
- Linear-inspired design with Inter font, clean spacing, and information-dense layouts

### Seeded Data
- 4 care team contacts: Kristina (BCBA), Jasmine (FMS Coordinator), Savauna (Behavior Analyst), Stephanie (School Coordinator)
- 2 AI instructions for scheduling and priority contacts
- 1 sample issue: Insurance authorization pending
- 1 context fact about Alina's care needs

### Next Steps
- Gmail OAuth integration for email monitoring
- Twilio SMS integration for alerts
- AI email processing with Gemini for summaries and categorization
- Real-time email polling and notification system