# ARMS — Advanced Resource Management System

[![CI/CD](https://github.com/yourusername/arms/actions/workflows/ci.yml/badge.svg)](https://github.com/yourusername/arms/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5-2D3748)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38B2AC)](https://tailwindcss.com/)

> **Plan capacity. Protect against uncertainty. Keep delivery on track.**

ARMS is an internal engineering resource & delivery management platform that helps engineering managers plan resource allocation, track engineering work, manage developer capacity, and proactively handle delivery risks.

## 🎯 Problem Statement

Engineering managers currently juggle disconnected tools:
- **Jira** for tasks, epics, and delivery dates
- **Zoho People** for leave records and employee info
- **Figma** for design references
- **Spreadsheets** for capacity calculations

This makes it difficult to:
- Understand actual team capacity
- Allocate tasks realistically
- Identify delivery risks early
- Account for unplanned leaves
- Reallocate developers when someone becomes unavailable
- Ensure stories have proper engineering breakdowns
- Track progress at an engineering-task level

## ✨ Features

### 🎯 Resource Management
- Developer profiles with roles, teams, working days, daily hours
- Automatic capacity calculation (working hours − holidays − leaves − buffers)
- Protected buffers for learning, meetings, code reviews
- Holiday and leave management (integrated with Zoho People)

### 📅 Resource Planner (Timeline View)
- Date-based planning (no sprints)
- Drag-and-drop allocation bars
- Over-allocation warnings with visual indicators
- Capacity visualization per developer per week
- Task dependency visualization

### 🔧 Engineering Breakdown & Review
- Structured checklist creation for every story/epic
- Hour estimates per checklist item
- Senior developer review workflow (comment, suggest changes, approve/reject)
- Progress tracking at checklist-item level
- Figma design links associated with stories

### ⚠️ Risk Engine & Recommendations
- Automatic risk detection:
  - Capacity shortfalls
  - Dependency slips
  - Overdue breakdowns
  - Over-allocations
  - Unplanned leaves
- Reallocation recommendations to minimize delivery delays
- Manager dashboard with team delivery health

### 🔗 Integrations
- **Jira**: Sync issues, epics, assignees, dates, dependencies
- **Zoho People**: Sync approved leaves, employee data
- **Figma**: Link designs to stories

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Next.js 15 App Router                   │
├─────────────────────────────────────────────────────────────┤
│  Server Components  │  Client Components  │  Server Actions  │
├─────────────────────────────────────────────────────────────┤
│                      tRPC / Server Actions                   │
├─────────────────────────────────────────────────────────────┤
│                        Prisma ORM                            │
├─────────────────────────────────────────────────────────────┤
│                    PostgreSQL Database                       │
└─────────────────────────────────────────────────────────────┘
```

### Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 15 (App Router) + React 19 |
| Language | TypeScript (strict) |
| Database | PostgreSQL + Prisma ORM |
| Auth | NextAuth.js v5 (Auth.js) |
| UI | shadcn/ui + Tailwind CSS |
| Forms | React Hook Form + Zod |
| Drag & Drop | @dnd-kit/core |
| Charts | Recharts |
| Testing | Vitest + Playwright |
| Deployment | Vercel + Neon/Render PostgreSQL |

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 16+
- npm/pnpm/yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/arms.git
cd arms

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your database URL and secrets

# Generate Prisma client
npm run db:generate

# Run migrations
npm run db:migrate

# Seed the database (optional)
npm run db:seed

# Start development server
npm run dev
```

Visit `http://localhost:3000` - you'll be redirected to `/login`.

### Test Accounts (after seeding)

| Role | Email | Password |
|------|-------|----------|
| Manager | manager@arms.dev | password123 |
| Senior Dev | senior1@arms.dev | password123 |
| Developer | dev1@arms.dev | password123 |

## 📁 Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── (auth)/            # Auth pages (login, register)
│   ├── (dashboard)/       # Protected dashboard pages
│   │   ├── dashboard/     # Main dashboard
│   │   ├── resources/     # Resource management
│   │   ├── planner/       # Capacity planner (timeline)
│   │   ├── breakdowns/    # Engineering breakdowns
│   │   └── settings/      # Settings
│   └── api/               # API routes
├── components/
│   ├── ui/                # shadcn/ui base components
│   ├── layout/            # Sidebar, Header, DashboardLayout
│   ├── dashboard/         # Dashboard widgets
│   ├── resources/         # Resource components
│   ├── planner/           # Planner timeline components
│   └── breakdowns/        # Breakdown components
├── lib/
│   ├── prisma.ts          # Prisma client singleton
│   ├── auth.ts            # NextAuth configuration
│   ├── capacity.ts        # Capacity calculation engine
│   ├── utils.ts           # Utility functions
│   └── validations.ts     # Zod schemas
├── types/                 # TypeScript types
├── hooks/                 # Custom React hooks
└── actions/               # Server Actions
prisma/
├── schema.prisma          # Database schema
└── seed.ts                # Database seeding
```

## 🧪 Testing

```bash
# Unit tests
npm run test

# Unit tests with UI
npm run test:ui

# E2E tests
npm run test:e2e
```

## 📦 Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Database

- **Development**: Local PostgreSQL or Docker
- **Production**: Neon, Supabase, Render, or Railway

### Environment Variables

```env
DATABASE_URL="postgresql://..."
AUTH_SECRET="generate-with-openssl-rand-base64-32"
NEXT_PUBLIC_APP_URL="https://your-domain.com"

# OAuth (optional)
GITHUB_ID=""
GITHUB_SECRET=""
GOOGLE_ID=""
GOOGLE_SECRET=""

# Integrations (optional)
JIRA_BASE_URL=""
JIRA_EMAIL=""
JIRA_API_TOKEN=""
ZOHO_CLIENT_ID=""
ZOHO_CLIENT_SECRET=""
FIGMA_ACCESS_TOKEN=""
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow the existing code style (ESLint + Prettier)
- Write tests for new features
- Update documentation as needed
- Keep PRs focused and atomic

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [shadcn/ui](https://ui.shadcn.com/) for beautiful components
- [Next.js](https://nextjs.org/) for the amazing framework
- [Prisma](https://www.prisma.io/) for the best ORM
- [@dnd-kit](https://dndkit.com/) for accessible drag-and-drop
- [Recharts](https://recharts.org/) for composable charts

---

**Built with ❤️ for engineering teams who want predictable delivery.**