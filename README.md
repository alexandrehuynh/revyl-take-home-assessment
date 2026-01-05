# Lead Funnel Validation Tool

A web application that helps companies validate their "Book a Demo" conversion flow. Enter any landing page URL and automatically test whether users can successfully schedule a demo meeting.

## Features

- **Automated Demo Button Detection**: Intelligently identifies "Book a Demo", "Schedule Demo", "Contact Sales", and similar CTAs
- **Form Detection & Auto-Fill**: Detects booking forms and fills them with test data
- **Booking Platform Recognition**: Identifies popular platforms (Calendly, HubSpot, Chilipiper, etc.)
- **Screenshot Capture**: Visual documentation of each step in the flow
- **Comprehensive Reporting**: Detailed insights, warnings, and actionable recommendations

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                           Frontend (React)                          │
│                                                                     │
│   ┌─────────────┐    ┌──────────────┐    ┌────────────────────┐   │
│   │  URL Input  │ -> │   API Call   │ -> │  Results Display   │   │
│   └─────────────┘    └──────────────┘    └────────────────────┘   │
│                                                                     │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ HTTP POST /api/validate
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                          Backend (Express)                          │
│                                                                     │
│   ┌──────────────────┐    ┌─────────────────────────────────────┐  │
│   │  Validation API  │ -> │    Browser Automation Service       │  │
│   │    (Routes)      │    │         (Playwright)                │  │
│   └──────────────────┘    └─────────────────────────────────────┘  │
│                                         │                           │
│                                         ▼                           │
│                           ┌─────────────────────────────────────┐  │
│                           │    Test Data Generator              │  │
│                           │    (Form filling utilities)         │  │
│                           └─────────────────────────────────────┘  │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## Tech Stack

### Backend
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Browser Automation**: Playwright (headless Chrome)
- **Validation**: Zod schema validation
- **Utilities**: UUID for test IDs

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **State Management**: React hooks (useState)

## Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd take-home-assessment

# Install backend dependencies
cd backend
npm install
npx playwright install chromium

# Install frontend dependencies
cd ../frontend
npm install
```

### Running the Application

```bash
# Terminal 1: Start the backend
cd backend
npm run dev

# Terminal 2: Start the frontend
cd frontend
npm run dev
```

Open http://localhost:3000 in your browser.

### Environment Variables

Create a `.env` file in the backend directory:

```env
PORT=3001
NODE_ENV=development
HEADLESS=true
```

## How It Works

### 1. URL Input
User enters a landing page URL (e.g., `https://www.revyl.ai/`)

### 2. Page Navigation
Playwright launches a headless browser and navigates to the URL

### 3. CTA Detection
The system scans the page for clickable elements and ranks them by relevance:
- "Book a Demo" → 100% confidence
- "Schedule Demo" → 95% confidence
- "Contact Sales" → 70% confidence
- "Get Started" → 50% confidence

### 4. Button Click
Clicks the highest-confidence CTA and waits for navigation

### 5. Booking Platform Detection
Identifies if the page uses a known scheduling platform:
- Calendly
- HubSpot Meetings
- Chilipiper
- Cal.com
- Acuity Scheduling
- And more...

### 6. Form Detection
Scans for form elements and identifies field types:
- Email, phone, name fields
- Company information
- Free-text areas

### 7. Form Filling (Optional)
Automatically fills detected forms with test data:
```typescript
{
  firstName: "Test",
  lastName: "User",
  email: "test.user.abc123@testvalidation.example.com",
  phone: "+1 (555) 123-4567",
  company: "Test Company Inc",
  jobTitle: "QA Engineer"
}
```

### 8. Results & Screenshots
Captures screenshots at each step and generates:
- Success/failure status
- Step-by-step execution log
- Insights and recommendations
- Warning messages for potential issues

## API Reference

### POST /api/validate

Start a new validation test.

**Request Body:**
```json
{
  "url": "https://example.com",
  "options": {
    "fillForms": true,
    "completeBooking": true,
    "testData": {
      "firstName": "Custom",
      "lastName": "Name",
      "email": "custom@email.com"
    }
  }
}
```

**Response:**
```json
{
  "success": true,
  "testId": "uuid-here",
  "result": {
    "id": "uuid-here",
    "url": "https://example.com",
    "status": "completed",
    "demoButtonFound": true,
    "demoButtonDetails": {
      "type": "button",
      "text": "Book a Demo",
      "confidence": 1.0
    },
    "bookingPlatform": {
      "name": "Calendly",
      "detected": true
    },
    "steps": [...],
    "insights": [...],
    "screenshots": [...]
  }
}
```

### GET /api/validate/:testId

Retrieve results of a specific test.

### GET /api/validate/:testId/screenshot/:name

Get a specific screenshot from a test.

## Project Structure

```
take-home-assessment/
├── backend/
│   ├── src/
│   │   ├── index.ts           # Express server entry point
│   │   ├── routes/
│   │   │   └── validate.ts    # API routes
│   │   ├── services/
│   │   │   └── browserAutomation.ts  # Playwright automation
│   │   ├── types/
│   │   │   └── index.ts       # TypeScript type definitions
│   │   └── utils/
│   │       └── testData.ts    # Test data generation
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── App.tsx            # Main React component
│   │   ├── main.tsx           # React entry point
│   │   ├── api/
│   │   │   └── validate.ts    # API client
│   │   ├── components/
│   │   │   ├── UrlInput.tsx   # URL input form
│   │   │   ├── ResultsSummary.tsx
│   │   │   ├── StepsList.tsx
│   │   │   └── ScreenshotViewer.tsx
│   │   └── types/
│   │       └── index.ts       # Frontend types
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.js
│
└── README.md
```

## Design Decisions

### Why Playwright?
- **Reliable**: Handles modern SPAs, iframes, and dynamic content
- **Cross-browser**: Can test on Chrome, Firefox, and Safari
- **Fast**: Headless mode for quick automation
- **Screenshots**: Built-in screenshot capabilities

### Why Pattern Matching for CTAs?
- **Flexibility**: Works without AI for simple cases
- **Speed**: No external API calls needed
- **Accuracy**: Common CTA patterns are well-known
- **Extendable**: Easy to add new patterns

### Why React + Vite?
- **Developer Experience**: Fast HMR and build times
- **Type Safety**: Full TypeScript support
- **Simplicity**: Minimal configuration

## Limitations & Future Improvements

### Current Limitations
1. **Calendar Selection**: Can detect calendars but not always select specific times
2. **CAPTCHA**: Cannot bypass CAPTCHA-protected forms
3. **Multi-step Flows**: Complex multi-page flows may not complete
4. **Authentication**: Cannot handle login-protected booking pages

### Potential Improvements
1. **AI Integration**: Use Claude for intelligent form filling and navigation
2. **WebSocket Updates**: Real-time progress streaming
3. **Parallel Testing**: Run multiple tests concurrently
4. **Scheduling**: Periodic automated testing
5. **Analytics Dashboard**: Historical test results and trends
6. **Custom Test Scenarios**: User-defined test scripts

## Example Test Sites

- https://www.revyl.ai/ - Has a "Book a demo" button leading to Calendly
- https://www.anthropic.com/ - Uses custom booking flow
- https://calendly.com/ - Direct scheduling widget

## License

MIT License - Built for Revyl AI take-home assessment
