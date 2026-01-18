# ChugR CRM

A sales CRM dashboard for managing outreach to liquor stores, smoke shops, and colleges.

![ChugR Logo](./client/public/chugr-logo.png)

## Overview

This CRM helps you:
- Log sales calls, visits, and emails
- Track customer profiles and sales pipeline
- View stores and colleges on an interactive map
- Find stores near colleges with radius search
- Generate sales reports

## Tech Stack

- **Frontend:** React + Vite + Tailwind CSS
- **Backend:** Node.js + Express
- **Database:** Google Sheets (easy backup/manual access)
- **Maps:** Leaflet (free) + Google Places API (for store discovery)
- **Auth:** Simple password protection

---

## 🚀 Quick Start (Local Development)

### Prerequisites

- Node.js 18+ installed ([download here](https://nodejs.org/))
- A Google account
- A code editor (VS Code recommended)

### Step 1: Clone and Install

```bash
# Navigate to where you want the project
cd ~/Desktop

# Copy the chugr-crm folder here (or clone from GitHub)

# Install dependencies for both frontend and backend
cd chugr-crm
npm install
cd client && npm install && cd ..
cd server && npm install && cd ..
```

### Step 2: Set Up Google Sheets (15-20 minutes)

This is the most involved step, but you only do it once. Follow carefully!

#### 2A: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click the project dropdown (top-left, next to "Google Cloud")
3. Click "New Project"
4. Name it `chugr-crm` and click "Create"
5. Wait for it to create, then select it from the dropdown

#### 2B: Enable the Google Sheets API

1. In the search bar at top, type "Google Sheets API"
2. Click on "Google Sheets API" in results
3. Click the blue "Enable" button
4. Wait for it to enable

#### 2C: Enable the Google Drive API

1. Search for "Google Drive API"
2. Click on it and click "Enable"

#### 2D: Create a Service Account

1. In the left sidebar, click "APIs & Services" → "Credentials"
2. Click "+ Create Credentials" at top
3. Select "Service account"
4. Name it `chugr-sheets-access`
5. Click "Create and Continue"
6. For role, select "Editor" and click "Continue"
7. Click "Done"

#### 2E: Get Your Credentials File

1. You'll see your new service account listed. Click on it.
2. Go to the "Keys" tab
3. Click "Add Key" → "Create new key"
4. Select "JSON" and click "Create"
5. A file will download (like `chugr-crm-xxxxx.json`)
6. **IMPORTANT:** Rename this file to `google-credentials.json`
7. Move it to the `server` folder in your project

#### 2F: Create Your Google Sheet

1. Go to [Google Sheets](https://sheets.google.com)
2. Create a new blank spreadsheet
3. Name it "ChugR CRM Database"
4. Look at the URL - it looks like:
   `https://docs.google.com/spreadsheets/d/ABC123XYZ.../edit`
5. Copy the ID part (the `ABC123XYZ...` between `/d/` and `/edit`)
6. Save this ID - you'll need it for the .env file

#### 2G: Share the Sheet with Your Service Account

1. In your Google Sheet, click "Share" (top right)
2. Open the `google-credentials.json` file you downloaded
3. Find the `"client_email"` field - it looks like:
   `chugr-sheets-access@chugr-crm.iam.gserviceaccount.com`
4. Copy that email address
5. Paste it in the "Share" dialog in Google Sheets
6. Give it "Editor" access
7. Uncheck "Notify people" and click "Share"

#### 2H: Set Up Sheet Tabs

The app will auto-create these, but you can also manually create 4 tabs (sheets) at the bottom:
- `Profiles`
- `Reachouts`
- `Sales`
- `Colleges`

### Step 3: Set Up Google Places API (for store search)

#### 3A: Enable Places API

1. Back in [Google Cloud Console](https://console.cloud.google.com/)
2. Search for "Places API" and enable it
3. Also search for and enable "Geocoding API"

#### 3B: Create an API Key

1. Go to "APIs & Services" → "Credentials"
2. Click "+ Create Credentials" → "API key"
3. Copy the key that appears
4. Click "Edit API key"
5. Under "API restrictions", select "Restrict key"
6. Check only: Places API, Geocoding API, Maps JavaScript API
7. Click "Save"

### Step 4: Create Environment Files

#### Server (.env file)

Create a file called `.env` in the `server` folder:

```env
# Google Sheets
GOOGLE_SHEETS_ID=your_spreadsheet_id_here
GOOGLE_CREDENTIALS_PATH=./google-credentials.json

# Google Places API
GOOGLE_PLACES_API_KEY=your_api_key_here

# App Password (change this!)
APP_PASSWORD=chugr2024

# Server
PORT=3001
NODE_ENV=development
```

#### Client (.env file)

Create a file called `.env` in the `client` folder:

```env
VITE_API_URL=http://localhost:3001
VITE_GOOGLE_MAPS_KEY=your_api_key_here
```

### Step 5: Initialize the Database

```bash
# From the server folder
cd server
npm run init-sheets
```

This creates the sheet tabs and adds seed data for testing.

### Step 6: Run the App!

Open two terminal windows:

**Terminal 1 (Backend):**
```bash
cd server
npm run dev
```

**Terminal 2 (Frontend):**
```bash
cd client
npm run dev
```

Open http://localhost:5173 in your browser. Use the password you set in `.env` to log in.

---

## 📁 Project Structure

```
chugr-crm/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI pieces
│   │   ├── pages/          # Main screens
│   │   ├── context/        # App state management
│   │   ├── hooks/          # Custom React hooks
│   │   └── utils/          # Helper functions
│   └── public/             # Static files (logo, etc.)
│
├── server/                 # Node.js backend
│   ├── routes/             # API endpoints
│   ├── services/           # Google Sheets logic
│   ├── middleware/         # Auth, error handling
│   └── scripts/            # Setup scripts
│
└── README.md               # This file
```

---

## 🔐 Security Notes

- The password protection is simple (good for a 2-person team)
- Google credentials stay on your server (never sent to browser)
- API keys are restricted to only the APIs you need
- For production, consider upgrading to Firebase Auth

---

## 🚢 Deployment Guide

See [DEPLOYMENT.md](./DEPLOYMENT.md) for step-by-step cloud deployment instructions.

---

## 📊 Google Sheets Schema

### Profiles Tab
| Column | Description |
|--------|-------------|
| id | Unique identifier (auto-generated) |
| storeName | Business name |
| storeType | liquor_store, smoke_shop, other |
| poc | Point of contact name |
| phone | Phone number |
| email | Email address |
| address | Full address |
| city | City |
| state | State abbreviation |
| lat | Latitude (for mapping) |
| lng | Longitude (for mapping) |
| status | new, pitched, trial, active, lost |
| totalUnitsSold | Sum from sales |
| lastContactDate | Most recent interaction |
| createdAt | When profile was created |
| googlePlaceId | For linking to Google Business |

### Reachouts Tab
| Column | Description |
|--------|-------------|
| id | Unique identifier |
| profileId | Links to Profile |
| date | Date of contact |
| method | walkin, email, phone, combo |
| poc | Who you spoke with |
| notes | Meeting notes |
| followUpDate | When to follow up |
| followUpContext | What to discuss |
| status | new, pitched, trial, reorder, lost |
| createdAt | When logged |

### Sales Tab
| Column | Description |
|--------|-------------|
| id | Unique identifier |
| profileId | Links to Profile |
| units | Number sold |
| pricePerUnit | Default $15 |
| totalAmount | units × price |
| dealType | consignment, net30, net60 |
| saleDate | When sold |
| deliveryDate | Target delivery |
| deliveryMethod | local, usps, ups |
| deliveryStatus | pending, shipped, delivered |
| createdAt | When logged |

### Colleges Tab
| Column | Description |
|--------|-------------|
| id | Unique identifier |
| name | College name |
| city | City |
| state | State |
| lat | Latitude |
| lng | Longitude |
| studentCount | Enrollment |
| type | public, private |

---

## 🆘 Troubleshooting

**"Cannot read properties of undefined"**
- Make sure your `.env` files are in the right folders
- Check that the Google Sheet ID is correct

**"Permission denied" from Google**
- Make sure you shared the sheet with the service account email
- Check that the service account has Editor access

**Map not loading**
- Verify your Google Maps API key is correct
- Check the browser console for errors

**Stores not appearing in search**
- Google Places API might not be enabled
- Check your API key restrictions

---

## 📞 Support

Having issues? Check:
1. All environment variables are set correctly
2. Google APIs are enabled
3. Sheet is shared with service account
4. Both server and client are running

---

Built with ☕ for the ChugR team
