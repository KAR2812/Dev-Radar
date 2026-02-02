# DevRadar Documentation

**Next.js-powered documentation site with MDX support**

## 🎯 Purpose

The Documentation site provides:
- Getting started guides
- CI provider webhook setup instructions
- API reference documentation
- Plugin SDK guides (future)

## ⚙️ Tech Stack

- **Next.js 14** - App Router
- **MDX** - Markdown with React components
- **Tailwind CSS** - Styling
- **TypeScript** - Type safety

## 📁 Project Structure

```
app/
├── docs/
│   ├── getting-started/
│   │   └── page.mdx
│   ├── ci-providers/
│   │   ├── github/page.mdx
│   │   └── gitlab/page.mdx
│   └── api/
│       ├── rest/page.mdx
│   │       └── websocket/page.mdx
├── layout.tsx
├── page.tsx
└── globals.css
```

## 🚀 Getting Started

### Installation

```bash
cd services/docs
npm install
```

### Running

```bash
# Development mode
npm run dev

# Build for production
npm run build

# Start production server
npm run start
```

Access at: http://localhost:3001

## 📝 Adding Documentation

### Create a new page

1. Create `.mdx` file in `app/docs/[category]/[page]/page.mdx`
2. Add frontmatter and content:

```mdx
# Page Title

Your content here with **markdown** formatting.

export default function Page({ children }) {
  return <div className="prose">{children}</div>
}
```

3. Update navigation in `app/layout.tsx`

### MDX Features

- All standard Markdown syntax
- React components
- Code syntax highlighting
- Custom styling via Tailwind

## 🎨 Styling

Uses Tailwind with custom prose styles for MDX content.

Global styles in `app/globals.css`:
- MDX prose classes
- Code block styling
- Link colors
- Heading hierarchy

## 🐳 Docker

Configured to build production bundle in Docker.

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
CMD ["npm", "run", "start"]
```

## 📚 Related

- [Main README](../../README.md)
- [Event Service](../event-service/README.md)
- [Audit Service](../audit-service/README.md)
- [Dashboard](../dashboard/README.md)
