# NOVA — Comprehensive API Reference & Developer Specification

This document provides complete documentation for the NOVA REST API. NOVA combines user-scoped PostgreSQL persistence with Row-Level Security (RLS) via Supabase and Google Gemini Generative AI.

---

## Architecture Overview

```
                      ┌──────────────────────────────────────┐
                      │    NOVA Single-Page Client (Vite)    │
                      │  https://nova-vert-nine.vercel.app   │
                      └──────────────────┬───────────────────┘
                                         │ HTTPS / Bearer Token
                                         ▼
                      ┌──────────────────────────────────────┐
                      │    Vercel Serverless Express Bridge   │
                      │          (api/index.js & [...path])   │
                      └──────────────────┬───────────────────┘
                                         │
                 ┌───────────────────────┴───────────────────────┐
                 ▼                                               ▼
  ┌─────────────────────────────┐                 ┌─────────────────────────────┐
  │     Supabase PostgreSQL     │                 │   Google Gemini 3.1 Flash   │
  │  Row Level Security (RLS)   │                 │  Multi-Model Cascade Engine │
  │  Auth + Realtime Messaging  │                 │  & Offline Domain Fallback  │
  └─────────────────────────────┘                 └─────────────────────────────┘
```

---

## Base URLs

- **Production (Vercel Serverless):** `https://nova-vert-nine.vercel.app/api`
- **Local Development:** `http://localhost:3001/api` (proxied by Vite at `http://localhost:5173/api`)

---

## Authentication & Authorization

All endpoints except `/api/health` require a valid Supabase JWT Bearer token in the `Authorization` header:

```http
Authorization: Bearer <supabase_access_token>
```

When an authenticated request is received:
1. `server/src/middleware/auth.ts` verifies the token with Supabase Auth.
2. The authenticated user context is injected into `req.user`.
3. A user-scoped Supabase client is attached (`req.supabaseClient`) containing the verified token, ensuring all database operations strictly enforce **PostgreSQL Row-Level Security (RLS)**.

---

## Standard Response Format

All responses follow a consistent, predictable JSON envelope:

### Success Response (`200 OK`, `201 Created`)
```json
{
  "success": true,
  "data": { ... }
}
```

### Error Response (`400`, `401`, `403`, `404`, `422`, `500`)
```json
{
  "success": false,
  "error": {
    "message": "Human-readable error description",
    "code": "ERROR_CODE_STRING",
    "details": [ ... ]
  }
}
```

---

## Core Endpoints

### 1. Health & Status

#### `GET /api/health`
Checks server health, uptime, and environment connectivity without exposing sensitive credentials.

- **Auth Required:** No
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "status": "ok"
    }
  }
  ```

---

### 2. Roadmaps Engine

#### `POST /api/roadmaps`
Generates a structured, multi-day technical learning roadmap using Gemini AI.

- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "goal": "Learn React and State Management",
    "level": "beginner",
    "targetDays": 14,
    "dailyMinutes": 30
  }
  ```
- **Validation Rules:**
  - `goal`: string, 3 to 100 characters.
  - `level`: `"beginner"` | `"intermediate"` | `"advanced"`.
  - `targetDays`: integer, between 3 and 90 days.
  - `dailyMinutes`: integer, between 15 and 240 minutes.
- **Response `201 Created`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "c1f7a0b3-90d1-4e12-b2c3-123456789abc",
      "userId": "usr_998811",
      "title": "Learn React and State Management Learning Path",
      "goal": "Learn React and State Management",
      "targetDays": 14,
      "dailyMinutes": 30,
      "level": "beginner",
      "progress": 0,
      "days": [
        {
          "id": "day_001",
          "dayNumber": 1,
          "topic": "Core Fundamentals: Components & JSX",
          "objectives": ["Understand JSX syntax", "Write functional components"],
          "concepts": ["JSX transformation", "Props contract", "Immutability"],
          "explanation": "Detailed pedagogical breakdown...",
          "practicalExample": "function Card({ title }) { return <h3>{title}</h3>; }",
          "practiceTask": "Build a modular ProfileCard component.",
          "estimatedMinutes": 30,
          "isCompleted": false
        }
      ]
    }
  }
  ```

#### `GET /api/roadmaps`
Retrieves all roadmaps belonging to the authenticated student.

- **Auth Required:** Yes
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": [ ... ]
  }
  ```

#### `GET /api/roadmaps/:id`
Retrieves a single roadmap with its full schedule of days and completion states.

- **Auth Required:** Yes
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": { ... }
  }
  ```

#### `PATCH /api/roadmaps/:id/days/:dayId`
Toggles or updates the completion status of a specific day in a roadmap.

- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "isCompleted": true
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "dayId": "day_001",
      "isCompleted": true,
      "roadmapProgress": 14
    }
  }
  ```

---

### 3. Socratic AI Learning Assistant

#### `POST /api/ai/chat`
Interacts with the Socratic AI tutor. Explains concepts, reviews code, and answers questions with domain-informed pedagogical guidelines.

- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "message": "How does useState work in React?",
    "conversationId": "conv_991823"
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "reply": "### React `useState` Hook Explained\n\n`useState` is a React Hook that lets functional components maintain state across renders...",
      "conversationId": "conv_991823"
    }
  }
  ```

#### `GET /api/ai/conversations`
Retrieves all AI tutoring chat threads for the student.

#### `GET /api/ai/conversations/:id/messages`
Retrieves message history for a specific tutoring conversation.

---

### 4. Daily Lessons & Mastery

#### `POST /api/lessons/generate`
Generates an interactive, modular daily lesson with concepts, code examples, interactive exercises, and vetted external resources.

- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "topic": "CSS Flexbox & Centering",
    "level": "beginner",
    "roadmapDayId": "optional-uuid"
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "explanation": "Flexbox is a one-dimensional layout model...",
      "concepts": ["Flex container vs items", "justify-content", "align-items"],
      "example": ".parent { display: flex; justify-content: center; align-items: center; }",
      "exercises": [
        "Center a modal card inside a full-height viewport container.",
        "Create a responsive navbar with spaced items."
      ],
      "resources": [
        { "title": "MDN Flexbox Guide", "url": "https://developer.mozilla.org/en-US/docs/Learn/CSS/CSS_layout/Flexbox" }
      ]
    }
  }
  ```

---

### 5. Automated Quizzes & Evaluation

#### `POST /api/quizzes/generate`
Generates a structured, multiple-choice technical assessment.

- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "topic": "JavaScript Scope & Closures",
    "questionCount": 5
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "success": true,
    "data": {
      "quizId": "quiz_09124",
      "title": "JavaScript Scope & Closures Assessment",
      "questions": [
        {
          "id": "q1",
          "question": "What is a closure in JavaScript?",
          "options": [
            "A function combined with references to its lexical environment",
            "A method to close network sockets",
            "A CSS positioning property",
            "A syntax error in strict mode"
          ]
        }
      ]
    }
  }
  ```
  *(Note: Correct answer keys are safely guarded in the database and never exposed to the client).*

#### `POST /api/quizzes/submit`
Submits student answers for server-side grading.

- **Auth Required:** Yes
- **Request Body:**
  ```json
  {
    "quizId": "quiz_09124",
    "answers": [
      { "questionId": "q1", "selectedAnswer": "A function combined with references to its lexical environment" }
    ]
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "score": 100,
      "passed": true,
      "totalQuestions": 1,
      "correctAnswers": 1,
      "results": [
        {
          "questionId": "q1",
          "isCorrect": true,
          "explanation": "A closure retains access to outer variables even after the outer function has returned."
        }
      ]
    }
  }
  ```

---

### 6. SkillX (Student Skill Exchange & Peer Matching)

#### `GET /api/skillx`
Discovers peer students filtered by complementary skills to learn and teach.

#### `POST /api/skillx/connections`
Sends a peer study connection request. Idempotent: returns existing connection if already requested.

- **Request Body:**
  ```json
  {
    "recipientId": "usr_other_student"
  }
  ```
- **Response `200 OK` / `201 Created`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "conn_4491",
      "status": "pending",
      "recipientId": "usr_other_student"
    }
  }
  ```

#### `GET /api/skillx/groups`
Retrieves study groups that the student is a member of or can join.

---

### 7. Progress & Analytics

#### `GET /api/progress/overview`
Retrieves consolidated analytics: completed lessons, active roadmaps, quiz average, study streak, and total learning hours.

#### `GET /api/progress/weekly`
Retrieves daily study minute aggregations for the past 7 days.

---

## Error Codes Reference

| HTTP Status | Code String | Description | Resolution |
|:---|:---|:---|:---|
| `400` | `INVALID_INPUT` | Malformed request body or JSON syntax error | Check payload against schema |
| `401` | `UNAUTHORIZED` | Missing or invalid Supabase Bearer token | Refresh session in Supabase Auth |
| `403` | `FORBIDDEN` | RLS violation; user does not own this resource | Authenticate as the resource owner |
| `404` | `NOT_FOUND` | Resource ID does not exist | Verify UUID parameter |
| `422` | `VALIDATION_ERROR` | Payload failed Zod schema checks | Inspect `details` array in error response |
| `500` | `INTERNAL_ERROR` | Unhandled server exception | Server automatically uses resilient fallbacks |
