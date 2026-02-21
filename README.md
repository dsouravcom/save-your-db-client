# SaveYourDB — Client

A modern, elegant web application for managing database backups and restores. Built with Next.js 16, React 19, TypeScript, and Tailwind CSS v4, offering a beautiful user interface for automated database backup orchestration.

## Overview

**SaveYourDB Client** is a full-stack Next.js frontend that provides:

- **User Authentication** — Register, login, and session management
- **Dashboard** — Overview of all your database configurations and backup status
- **Database Configuration** — Add, edit, and manage PostgreSQL & MySQL connections
- **Backup Management** — Trigger backups, view backup history, and download backups
- **Database Restore** — Restore from any backup with flexible target selection
- **Restore History** — Complete audit trail of all restore operations with detailed analytics
- **Settings** — User profile and account management
- **Dark/Light Theme** — Modern theme toggle with next-themes
- **Responsive Design** — Mobile-first, glassmorphism UI with smooth animations

---

## Tech Stack

| Technology          | Version | Purpose                         |
| ------------------- | ------- | ------------------------------- |
| **Next.js**         | 16.1.6  | React framework with App Router |
| **React**           | 19.2.3  | UI library                      |
| **TypeScript**      | ^5      | Type safety                     |
| **Tailwind CSS**    | ^4      | Utility-first styling           |
| **Framer Motion**   | ^12     | Smooth animations               |
| **Radix UI**        | Latest  | Accessible component primitives |
| **React Hook Form** | ^7      | Form state management           |
| **Zod**             | ^4      | Schema validation               |
| **Axios**           | ^1      | HTTP client                     |
| **date-fns**        | ^4      | Date formatting                 |
| **Lucide Icons**    | ^0.575  | Icon library                    |
| **next-themes**     | ^0.4    | Theme management                |

---

## Project Structure

```
client/
├── app/
│   ├── layout.tsx                    # Root layout with providers
│   ├── page.tsx                      # Landing/home page
│   ├── globals.css                   # Global styles
│   ├── (auth)/                       # Auth layout group
│   │   ├── login/page.tsx            # Login page
│   │   └── register/page.tsx         # Registration page
│   └── dashboard/
│       ├── page.tsx                  # Dashboard overview
│       ├── settings/page.tsx         # User settings & profile
│       ├── [id]/page.tsx             # DB config details & backups
│       ├── [id]/edit/page.tsx        # Edit DB config
│       └── [id]/history/page.tsx     # Restore history for specific DB
├── components/
│   ├── navbar.tsx                    # Top navigation with profile dropdown
│   ├── theme-provider.tsx            # Theme provider setup
│   ├── theme-toggle.tsx              # Dark/light mode toggle
│   └── ui/                           # Radix UI component wrappers
│       ├── button.tsx                # Button component
│       ├── dialog.tsx                # Modal dialog
│       ├── dropdown-menu.tsx         # Dropdown menu
│       ├── input.tsx                 # Text input
│       ├── label.tsx                 # Form label
│       ├── select.tsx                # Dropdown select
│       └── table.tsx                 # Data table
├── context/
│   └── auth-context.tsx              # Global auth state & hooks
├── lib/
│   ├── api.ts                        # Axios instance & API config
│   ├── utils.ts                      # Utility functions
│   └── validations/
│       └── auth.ts                   # Zod schemas for auth forms
├── types/
│   └── index.ts                      # TypeScript interfaces & types
├── public/                           # Static assets
├── next.config.ts                    # Next.js configuration
├── tailwind.config.ts                # Tailwind CSS configuration
├── postcss.config.mjs                # PostCSS configuration
├── tsconfig.json                     # TypeScript configuration
├── eslint.config.mjs                 # ESLint configuration
├── package.json                      # Dependencies
└── README.md                         # This file
```

---

## Features

### 🔐 Authentication

- **User Registration** — Email & password signup with validation
- **Login & Logout** — Secure session management
- **Profile Page** — View user details with join date

### 📊 Dashboard

- **Overview** — Quick stats on all databases and backups
- **Database List** — Grid/table view of all configured databases
- **Statistics** — Backup success rate, total backups, activity charts
- **Quick Actions** — Add new database, refresh data

### 💾 Database Management

- **Create Config** — Add PostgreSQL or MySQL databases
    - Support for **URL mode** (single connection string)
    - Support for **fields mode** (host, port, user, password)
- **Edit Config** — Update database connection details
- **Soft Delete** — Archive configs while preserving history
- **Pause/Unpause** — Temporarily stop backups

### 🔄 Backup Management

- **Backup List** — See all backups for a database with timestamps and status
- **Trigger Backup** — Manually start a backup anytime
- **Download Backup** — Get presigned S3 URLs for backup files
- **Backup Stats** — Success rate, trend charts, daily activity

### ↩️ Database Restore

- **Easy Restore** — One-click restore from any successful backup
- **Flexible Targets** — Restore to:
    - Same database
    - Another saved database config
    - Ad-hoc connection details
- **Restore History** — Full audit trail with connection details

### 📈 Restore History

- **Timeline View** — Chronological list of all restore operations
- **Expandable Details** — See full connection info, error messages (if any)
- **Status Badges** — Visual indicators for success/failure
- **Filter & Search** — Find restores by date, status, or backup file
- **Export** — Copy history for audit purposes

### 🎨 Modern UI/UX

- **Glassmorphism Design** — Frosted glass effects with backdrop blur
- **Soft Color Palette** — Gentle oklch-based colors (no sharp gradients)
- **Dark/Light Theme** — System-aware theme with toggle
- **Smooth Animations** — Framer Motion for page transitions and interactions
- **Responsive Layout** — Mobile, tablet, and desktop optimized
- **Accessibility** — WCAG-compliant Radix UI components

---

## Installation & Setup

### Prerequisites

- **Node.js** 18+ and **npm**
- **Backend Server** running at `http://localhost:5000` (or configured API URL)

### 1. Clone & Install Dependencies

```bash
git clone <repo-url>
cd backupper-service/client
npm install
```

### 2. Environment Setup

Create a `.env.local` file in the `client` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### 3. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Variables

| Variable              | Required | Default                   | Description          |
| --------------------- | -------- | ------------------------- | -------------------- |
| `NEXT_PUBLIC_API_URL` | ❌       | http://localhost:5000/api | Backend API base URL |

---

## Pages & Routes

| Route                     | Component                         | Description                      |
| ------------------------- | --------------------------------- | -------------------------------- |
| `/`                       | `page.tsx`                        | Landing page with call-to-action |
| `/register`               | `(auth)/register/page.tsx`        | User registration                |
| `/login`                  | `(auth)/login/page.tsx`           | User login                       |
| `/dashboard`              | `dashboard/page.tsx`              | Main dashboard overview          |
| `/dashboard/settings`     | `dashboard/settings/page.tsx`     | User profile & settings          |
| `/dashboard/[id]`         | `dashboard/[id]/page.tsx`         | Database details & backups       |
| `/dashboard/[id]/edit`    | `dashboard/[id]/edit/page.tsx`    | Edit database config             |
| `/dashboard/[id]/history` | `dashboard/[id]/history/page.tsx` | Restore history for database     |

---

## Key Components

### AuthContext

Provides global authentication state:

```tsx
const { user, loading, login, register, logout } = useAuth();
```

### Navbar

Dynamic navigation with profile dropdown and theme toggle.

### API Client

Axios instance with cookie-based authentication automatically handled.

---

## Development Scripts

```bash
# Start dev server with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

---

## Build & Deployment

### Development

```bash
npm run dev
```

### Production Build

```bash
npm run build
npm start
```

---

## Performance Optimization

✅ **Implemented**

- Code Splitting — Next.js automatic route-based splitting
- Image Optimization — next/image component
- CSS Optimization — Tailwind CSS purging & minification
- Dynamic Imports — Lazy-loaded components with Suspense
- Minified bundles — Production-optimized JavaScript

---

## Troubleshooting

### API Requests Fail (CORS Error)

- Ensure backend is running at configured `NEXT_PUBLIC_API_URL`
- Check backend `CORS_ORIGIN` includes frontend URL
- Verify cookies are enabled in browser

### Styling Issues (Dark Mode Not Working)

- Clear `.next` cache: `rm -rf .next`
- Restart dev server: `npm run dev`

### Form Submission Fails

- Verify Zod validation schema matches backend API
- Check API response format matches expected types
- Review network tab in DevTools for error details

---

## Security Best Practices

✅ **Implemented**

- JWT tokens stored in **httpOnly cookies** (XSS-safe)
- Input validation with Zod before submission
- CORS configured to accept only trusted origins
- No secrets in client-side code

---

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+
- Mobile browsers (iOS Safari 14+, Chrome Android)

---

## License

ISC

---

## Related Documentation

- [Backend README](../server/README.md) — Server setup & API
- [API_DOCS](../server/API_DOCS.md) — Complete REST API reference
- [Next.js Docs](https://nextjs.org/docs) — Framework documentation
- [React Docs](https://react.dev) — React library reference
- [Tailwind CSS](https://tailwindcss.com/docs) — CSS framework
- [Framer Motion](https://www.framer.com/motion) — Animation library
