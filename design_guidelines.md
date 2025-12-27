# Alina Care Assistant - Design Guidelines

## Design Approach: Linear-Inspired Productivity System

**Rationale**: This is a critical care coordination tool requiring clarity, speed, and information density. Drawing from Linear's design language - clean typography, purposeful spacing, and focus on content over decoration.

**Core Principles**:
- Information hierarchy over visual flair
- Scannable, dense layouts for email/contact lists
- Clear action states (read/unread, urgent/normal)
- Mobile-first for SMS interaction patterns

---

## Typography

**Font Stack**: Inter (Google Fonts)
- **Headings**:
  - H1: 2xl (32px), font-semibold - Dashboard title, section headers
  - H2: xl (24px), font-semibold - Card titles, modal headers
  - H3: lg (20px), font-medium - List section headers
- **Body**:
  - Primary: base (16px), font-normal - Email content, descriptions
  - Secondary: sm (14px), font-normal - Metadata, timestamps
  - Caption: xs (12px), font-medium - Labels, badges
- **Mono**: 'Courier New' for email IDs, technical data

---

## Layout System

**Spacing Primitives**: Tailwind units of **2, 4, 6, 8, 12, 16**
- Tight spacing: `gap-2`, `p-2` (8px) - List items, compact cards
- Standard spacing: `gap-4`, `p-4` (16px) - Card padding, form fields
- Section spacing: `gap-6`, `py-6` (24px) - Between card groups
- Large spacing: `gap-8`, `p-8` (32px) - Page margins, modal padding
- Extra spacing: `gap-12`, `py-12` (48px) - Major section breaks

**Grid Structure**:
- Dashboard: `max-w-7xl mx-auto px-4`
- Two-column layouts: `grid grid-cols-1 lg:grid-cols-3 gap-6` (sidebar + main content 1:2 ratio)
- Email lists: Full width with `max-w-4xl` for readability

---

## Component Library

### Navigation
- **Top Bar**: Fixed header with logo, status indicators, user menu
  - Height: `h-16`
  - Layout: Logo left, actions right, search center (optional)
  - Mobile: Hamburger menu with slide-out drawer

### Dashboard Cards
- **Email List Card**: Compact, scannable rows
  - Row structure: Avatar/Icon (8x8) | Sender name + timestamp | Subject (truncate) | Badge (urgent/category)
  - Hover state: Subtle background shift
  - Unread: Bold subject, accent border-left (2px)
- **Stats Cards**: Grid of metric displays
  - Layout: `grid-cols-2 md:grid-cols-4 gap-4`
  - Content: Large number (2xl), label (sm), trend indicator

### People Directory
- **Contact Cards**: Dense list with quick actions
  - Format: Name (medium), Role + Org (sm gray), Priority badge, Email (xs mono)
  - Actions: SMS/Email icons on hover

### SMS Interface
- **Conversation View**: Chat-style thread
  - Inbound: Left-aligned, neutral background
  - Outbound: Right-aligned, subtle accent background
  - Timestamp: Below message, xs gray
  - Input: Fixed bottom bar with text area + send button

### Forms
- **Input Fields**: Clean, label-above pattern
  - Labels: sm font-medium, mb-2
  - Inputs: `p-3 border rounded-lg`, focus ring
  - Validation: Error text below (xs, error tone)

### Modals & Overlays
- **Email Detail Modal**: Full email view
  - Header: Sender info, timestamp, actions (mark read, create issue)
  - Body: Full email content with preserved formatting
  - Footer: AI summary card, related issues

### Badges & Status Indicators
- **Urgency**: Pill-shaped badges
  - High: Filled, bold
  - Medium: Outlined
  - Low: Subtle, ghost style
- **Categories**: Small rounded badges with category label
- **Read/Unread**: Dot indicator (w-2 h-2 rounded-full)

---

## Data Display

### Email Thread View
- **Timeline Layout**: Vertical timeline with connected emails
  - Connector line between related messages
  - Collapse/expand thread view
  - Quick actions: Reply via SMS, Create issue, Mark resolved

### Issue Tracker
- **Kanban-style**: Open → Waiting → Resolved
  - Cards: Issue title (medium), description snippet, last update, related emails count
  - Drag to update status (optional in MVP)

---

## Responsive Behavior

**Breakpoints**:
- Mobile (base): Single column, stacked navigation
- Tablet (md: 768px): Two-column where appropriate, collapsible sidebar
- Desktop (lg: 1024px): Full layout with fixed sidebar

**Mobile Priorities**:
- SMS interface optimized for thumb reach
- Email list with swipe actions (mark read, urgent)
- Bottom navigation for key sections

---

## Animation & Interaction

**Minimal, Purposeful Motion**:
- Page transitions: None (instant load)
- Modal/drawer: Subtle slide-in (150ms ease)
- Loading states: Skeleton screens (no spinners)
- Hover states: Background opacity shift (no scale/transform)
- Badge updates: Gentle fade-in for new urgent items

---

## Images

**No hero images** - This is a utility application where dashboard/data takes priority.

**Avatar/Icons**:
- Use Heroicons (via CDN) for UI icons
- Contact avatars: Initials in circular badge if no photo provided
- Organization logos: 32x32px, displayed in contact cards