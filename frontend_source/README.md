# Dramora Web Portal & Admin CMS - React Frontend Source

Welcome to the uncompiled source code for the **Dramora** Web Streaming Portal and Administrative Control Panel (CMS).

This frontend application is built with modern web technologies:
- **React 19**
- **Vite** (Next-Generation Frontend Tooling)
- **Tailwind CSS v4** (Utility-first styling with custom cinematic dark theme)
- **Lucide React** (Consistent UI iconography)
- **Hls.js** (Adaptive Bitrate Streaming for HLS / M3U8 video playback)
- **Native Fetch API** (High-performance API client with error handling)
- **Socket.io Client** (Real-time updates)

---

## 📁 Directory Structure

```text
frontend_source/
├── public/              # Static assets, favicons, logos, placeholders
├── src/
│   ├── assets/          # Icons, illustrations, styles
│   ├── components/      # UI components, modals, cards, DramoraPlayer
│   │   ├── admin/       # Dedicated CMS management tabs & dialogs
│   │   └── common/      # Reusable widgets (BrandText, RecaptchaWidget)
│   ├── context/         # AuthContext, LanguageContext
│   ├── pages/           # Customer portal & Admin CMS views
│   ├── services/        # Centralized REST API client & helpers
│   ├── utils/           # Client-side watch progress and sync utilities
│   ├── App.jsx          # Root routing, route guards & app providers
│   ├── main.jsx         # Application entry point
│   └── index.css        # Global CSS variables, scrollbars & tokens
├── package.json         # Dependencies and build scripts
├── vite.config.js       # Vite configuration
└── tailwind.config.js   # Tailwind custom design system
```

---

## 🚀 Getting Started (Development Mode)

### 1. Prerequisites
- **Node.js**: v20.x or higher LTS
- **npm**: v9.x or higher (or pnpm / yarn)

### 2. Installation
Open your terminal in this directory (`frontend_source`) and install the required dependencies:

```bash
npm install
```

### 3. Configure API Endpoint
In development mode, Vite automatically proxies `/api` and `/uploads` requests to `http://localhost:5000` (or your configured backend URL). You can customize this in `vite.config.js` or via environment variables (`VITE_API_BASE_URL`).

### 4. Run Development Server
```bash
npm run dev
```
Open your browser at `http://localhost:5173` to preview live changes with instant Hot Module Replacement (HMR).

---

## 📦 Building for Production

When you are ready to compile the frontend for deployment:

```bash
npm run build
```

This compiles optimized HTML, JavaScript, and CSS bundles into the `dist/` directory.

To deploy into the unified Dramora backend:
Copy all files from `frontend_source/dist/` into `code/public/`. The Node.js Express server automatically serves these compiled assets at the root URL.

---

## 🎨 Rebranding & Customization
- **Logos & Branding**: Update files in `public/` and `src/assets/`.
- **Colors & Typography**: Modify `src/index.css` and `tailwind.config.js` to change primary accents, background tones, and font families.
- **Admin Navigation**: Configure sidebar navigation and permissions in `src/components/admin/AdminSidebar.jsx` and `src/pages/AdminDashboardPage.jsx`.

---

© 2026 Dramora Stream. All rights reserved.
