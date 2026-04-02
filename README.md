# 🚀 Fullstack Ad Agency Platform

A scalable full-stack advertising platform with real-time analytics,
AI-powered insights, and campaign management.

------------------------------------------------------------------------

## 🧰 Tech Stack

### 🎨 Frontend

-   React 18\
-   Tailwind CSS\
-   Recharts\
-   React Hook Form\
-   Axios\
-   Vite

### ⚙️ Backend (Campaign API)

-   FastAPI\
-   SQLAlchemy\
-   PostgreSQL\
-   JWT Authentication\
-   SlowAPI (Rate Limiting)

### 🤖 AI Microservice

-   FastAPI\
-   OpenAI API\
-   Server-Sent Events (SSE)\
-   Docker

### 🔄 Real-Time Communication

-   WebSockets (FastAPI native)

### 🗄️ Database

-   PostgreSQL\
-   Alembic (Migrations)

### 🐳 Orchestration

-   Docker Compose

------------------------------------------------------------------------

## 📁 Project Structure

Fullstack_Ad_Agency/ │ ├── backend/\
├── frontend/\
├── ai_service/\
├── docker-compose.yml └── README.md

------------------------------------------------------------------------

## ⚡ Features

-   Campaign Management System\
-   Real-time Analytics Dashboard\
-   AI-powered Ad Content Generation\
-   Rate-limited APIs for security\
-   JWT-based authentication\
-   WebSocket-based live updates\
-   Scalable microservice architecture

------------------------------------------------------------------------

## 🛠️ Setup Instructions

### 1. Clone the Repository

git clone https://github.com/MaazJavaid10/Fullstack_Ad_Agency.git\
cd Fullstack_Ad_Agency

------------------------------------------------------------------------

### 2. Environment Variables

Backend `.env`
DATABASE_URL=postgresql://user:password@db:5432/ad_agency\
SECRET_KEY=your_secret_key

AI Service `.env` OPENAI_API_KEY=your_openai_api_key

------------------------------------------------------------------------

### 3. Run with Docker

docker-compose up --build

------------------------------------------------------------------------

## 🌐 Services

Frontend: http://localhost:5173\
Backend: http://localhost:8000\
AI Service: http://localhost:8001

------------------------------------------------------------------------

## 🔐 Authentication

Authorization: Bearer `<your_token>`{=html}

------------------------------------------------------------------------

## 📡 Real-Time Features

-   WebSockets for live updates\
-   SSE for AI streaming

------------------------------------------------------------------------

## 🧪 API Docs

http://localhost:8000/docs

------------------------------------------------------------------------

## 📦 Deployment

-   AWS\
-   DigitalOcean\
-   Azure

------------------------------------------------------------------------

## 🤝 Contributing

1.  Fork\
2.  Create branch\
3.  Commit\
4.  Push\
5.  PR

------------------------------------------------------------------------

## 📄 License

MIT License

------------------------------------------------------------------------

## 👨‍💻 Author

Maaz Javaid Siddique
