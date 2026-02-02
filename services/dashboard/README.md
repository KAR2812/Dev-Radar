# DevRadar Dashboard

**Real-time CI/CD monitoring dashboard built with React + TypeScript**

## 🎯 Purpose

The Dashboard is the primary user interface for DevRadar, providing:
- Real-time build monitoring via WebSocket
- Build wall with status visualization
- Flaky test indicators
- Security vulnerability alerts
- Drill-down views for builds, jobs, and tests

## ⚙️ Tech Stack

- **React** 18 - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Socket.IO Client** - Real-time updates
- **TanStack Query** - Data fetching
- **Axios** - HTTP client
- **Lucide React** - Icons
- **date-fns** - Date formatting

## 📁 Project Structure

```
src/
├── components/
│   └── BuildWall/
│       ├── BuildWall.tsx       # Main grid view
│       ├── BuildCard.tsx       # Individual build card
│       └── StatusBadge.tsx     # Status indicator
├── hooks/
│   ├── useWebSocket.ts         # WebSocket connection
│   └── useBuilds.ts            # React Query hooks
├── services/
│   └── api.ts                  # API client
├── types/
│   └── index.ts                # TypeScript types
├── App.tsx                     # Root component
├── main.tsx                    # Entry point
└── index.css                   # Global styles
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
cd services/dashboard
npm install
```

### Environment Variables

Create `.env`:

```bash
VITE_API_URL=http://localhost:8000
VITE_WS_URL=http://localhost:3000
VITE_APP_NAME=DevRadar
```

### Running

```bash
# Development mode
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## 🎨 Features

### Real-Time Build Wall

- Grid layout with responsive columns
- Color-coded status badges:
  - 🟡 Queued - Yellow
  - 🔵 Running  - Blue (pulsing)
  - 🟢 Success - Green
  - 🔴 Failed - Red
  - ⚪ Cancelled - Gray

### WebSocket Integration

- Automatic reconnection
- Room-based subscriptions
- Ping/pong for health
- Real-time event updates

### Build Cards

Display:
- Repository name
- Build number
- Commit SHA (short)
- Commit message
- Author
- Duration
- Branch
- Time ago
- Vulnerability count

### Glassmorphism UI

- Dark mode optimized
- Frosted glass effects
- Smooth animations
- Hover effects

## 🔌 API Integration

### REST API

```typescript
// Fetch builds
const { data } = useBuilds({ status: ['running', 'failed'] });

// Fetch single build
const { data: build } = useBuild(123);

// Fetch build jobs
const { data: jobs } = useBuildJobs(123);
```

### WebSocket

```typescript
const { isConnected, lastEvent, subscribe } = useWebSocket();

// Subscribe to repositories
subscribe(['owner/repo1', 'owner/repo2']);

// Listen for events
useEffect(() => {
  if (lastEvent) {
    console.log('New event:', lastEvent);
  }
}, [lastEvent]);
```

## 🐳 Docker

The dashboard is configured to run in Docker via the root `docker-compose.yml`.

### Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 3002

CMD ["npm", "run", "dev"]
```

## 📊 Performance

- Virtual scrolling for large datasets
- Optimistic UI updates
- Debounced filters
- Memoized components
- Code splitting

##  State Management

- **TanStack Query** - Server state
- **React useState** - Local UI state
- **WebSocket** - Real-time state

## 🎓 Future Enhancements

- [ ] Build detail modal
- [ ] Job drill-down view
- [ ] Test results viewer
- [ ] Flaky test alerts
- [ ] Security vulnerability detail
- [ ] Filters panel
  - [ ] Repository filter
  - [ ] Status filter
  - [ ] Cloud provider filter
  - [ ] Date range picker
- [ ] Search functionality
- [ ] Export to CSV
- [ ] Dark/light mode toggle
- [ ] Keyboard shortcuts

## 📚 Related Documentation

- [Main README](../../README.md)
- [Event Service](../event-service/README.md)
- [Audit Service](../audit-service/README.md)

## 🤝 Contributing

See main [Contributing Guidelines](../../CONTRIBUTING.md)

## 📄 License

MIT License - See [LICENSE](../../LICENSE)
