# 🚀 AI Website Builder

### Build Anything. Just Describe It.

An advanced AI-powered website builder that allows anyone to create, customize, preview, edit, and publish professional websites using simple natural language prompts — without requiring programming knowledge.

Built with modern web technologies, Python Flask, Supabase, and Google Gemini AI.

🔗 https://ai-website-builder-build-websites-w.vercel.app

---

## 🌟 Project Overview

AI Website Builder is a next-generation SaaS platform designed to simplify website development using Artificial Intelligence.

Users can describe their website requirements in natural language, and the AI engine generates website layouts, content, components, and responsive code.

The platform provides a visual editor, live preview, source code editing, website management, and publishing capabilities.

**Our Vision:** Make professional website creation accessible to everyone.

## ✨ Key Features

- 🤖 AI-powered website generation
- 💬 Natural language prompt interface
- 🎨 Drag-and-drop visual editor
- 📱 Responsive website generation
- 👀 Real-time website preview
- 🧩 Ready-to-use website templates
- 💻 Source code editor
- 📦 Download website source as ZIP
- 🌐 Website publishing
- 🔍 SEO optimization
- 📊 Website analytics
- 👥 Team collaboration
- 💳 Subscription management
- 🛠️ Admin dashboard

---

## 📦 Project Modules

### Phase 1 – Core Modules (Initial Release)

| No. | Module | Description |
|---|---|---|
| 01 | Landing Page | Main platform homepage |
| 02 | Authentication | Login, signup and user security |
| 03 | User Dashboard | Manage website projects |
| 04 | AI Prompt Generator | Convert user descriptions into structured prompts |
| 05 | AI Generation Engine | Generate complete websites using AI |
| 06 | Template Library | Ready-made website templates |
| 07 | Drag-and-Drop Editor | Visually customize websites |
| 08 | Live Preview | Preview websites on different devices |
| 09 | Media & Asset Management | Upload and manage images and assets |
| 10 | SEO Optimization | Improve website search visibility |
| 11 | Website Publishing | Publish websites online |
| 12 | Code Editor & Export | Edit and download source code |
| 13 | AI Assistant | Modify websites using AI conversations |
| 14 | Website Analytics | Track website performance |
| 15 | Subscription & Payment | Manage pricing and payments |
| 16 | Collaboration | Work with team members |
| 17 | Notifications & Support | Notifications and customer support |
| 18 | Admin Panel | Manage users and platform operations |

### Phase 2 – Upcoming Modules (Future Updates)

| No. | Upcoming Module | Description |
|---|---|---|
| 19 | Voice-to-Website | Create websites using voice commands |
| 20 | Screenshot-to-Website | Convert screenshots into websites |
| 21 | Website Redesign AI | Redesign existing websites |
| 22 | Multi-language AI | Generate multilingual websites |
| 23 | AI Code Debugger | Automatically detect and fix code errors |
| 24 | AI Logo Generator | Generate logos and brand identities |
| 25 | E-commerce Builder | Create complete online stores |
| 26 | AI SEO Writer | Generate SEO-friendly content |
| 27 | Website Version Control | Save and restore website versions |
| 28 | AI Accessibility Checker | Analyze website accessibility |

**Total: 28 planned modules — 18 core and 10 upcoming.**

---

## 🛠️ Technology Stack

### Frontend
- React.js
- TypeScript
- Tailwind CSS
- Framer Motion
- React Router

### Backend
- Python
- Flask
- REST API

### Database & Authentication
- Supabase
- PostgreSQL
- Supabase Authentication
- Supabase Storage

### Artificial Intelligence
- Google Gemini API
- Natural Language Processing
- AI-powered code generation
- AI content generation

### Additional Tools
- Monaco Editor
- GrapesJS or equivalent visual editor
- Chart.js / Recharts
- Git & GitHub

---

## 🏗️ System Architecture

```text
                 USER
                   |
                   v
          REACT FRONTEND
                   |
          -------------------
          |        |        |
          v        v        v
       Dashboard  Editor  Templates
          |        |        |
          -------------------
                   |
                   v
             FLASK BACKEND
                   |
          -------------------
          |        |        |
          v        v        v
       Gemini   Supabase  Storage
          |        |        |
          -------------------
                   |
                   v
          AI WEBSITE GENERATION
                   |
                   v
           LIVE WEBSITE PREVIEW
                   |
                   v
             PUBLISH WEBSITE
```

---

## ⚙️ Installation & Setup

### Prerequisites

Install the following:

- Node.js and npm
- Python 3.10+
- Git
- Supabase account
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/ai-website-builder.git
```

```bash
cd ai-website-builder
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env` file:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

### 3. Backend Setup

Open another terminal:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file:

```env
FLASK_APP=app.py
FLASK_DEBUG=True

SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key

GEMINI_API_KEY=your_gemini_api_key
```

Start Flask:

```bash
flask run --port 5000
```

---

## 📁 Project Structure

```text
ai-website-builder/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── modules/
│   │   ├── layouts/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── context/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
│
├── backend/
│   ├── app/
│   │   ├── routes/
│   │   ├── models/
│   │   ├── services/
│   │   ├── ai/
│   │   ├── middleware/
│   │   └── utils/
│   ├── app.py
│   ├── config.py
│   └── requirements.txt
│
├── database/
│   └── schema.sql
│
├── docs/
│
├── .gitignore
├── README.md
└── LICENSE
```

*Note: This is the planned project structure. Actual folders and files will be added during development.*

---

## 🔐 Security

- Secure authentication and authorization.
- Environment variables for API keys.
- Database access policies.
- User-specific project permissions.
- Secure API endpoints.
- Input validation and sanitization.
- Isolated website previews and deployments.

Never commit `.env` files or private API keys to GitHub.

---

## 🚀
