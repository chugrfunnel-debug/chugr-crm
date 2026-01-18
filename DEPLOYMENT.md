# ChugR CRM - Deployment Guide

This guide walks you through deploying ChugR CRM to the cloud so you can access it from anywhere.

## Architecture Overview

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│                 │     │                 │     │                 │
│  Vercel         │────▶│  Render         │────▶│  Google Sheets  │
│  (Frontend)     │     │  (Backend)      │     │  (Database)     │
│                 │     │                 │     │                 │
└─────────────────┘     └─────────────────┘     └─────────────────┘
     React App            Node.js API           Your Data
```

---

## Step 1: Prepare Your Code

### 1A: Create a GitHub Account (if needed)

1. Go to [github.com](https://github.com)
2. Sign up for a free account
3. Verify your email

### 1B: Push Code to GitHub

```bash
# In your chugr-crm folder
git init
git add .
git commit -m "Initial commit"

# Create a new repo on GitHub (click + in top right → New repository)
# Name it "chugr-crm", keep it private
# Don't initialize with README

# Connect and push (replace YOUR_USERNAME)
git remote add origin https://github.com/YOUR_USERNAME/chugr-crm.git
git branch -M main
git push -u origin main
```

---

## Step 2: Deploy Backend to Render

### 2A: Create Render Account

1. Go to [render.com](https://render.com)
2. Sign up with GitHub (easiest)
3. Authorize Render to access your repos

### 2B: Create Web Service

1. Click "New +" → "Web Service"
2. Connect your `chugr-crm` repo
3. Configure:
   - **Name:** `chugr-crm-api`
   - **Region:** Ohio (US East) or closest to you
   - **Branch:** main
   - **Root Directory:** `server`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free

### 2C: Add Environment Variables

In the Render dashboard, go to "Environment" and add:

```
GOOGLE_SHEETS_ID=your_spreadsheet_id
GOOGLE_PLACES_API_KEY=your_api_key
APP_PASSWORD=your_secure_password
NODE_ENV=production
PORT=3001
```

### 2D: Add Google Credentials

Since we can't upload files to Render directly, we'll use an environment variable:

1. Open your `google-credentials.json` file
2. Copy the ENTIRE contents
3. In Render, add an environment variable:
   - Key: `GOOGLE_CREDENTIALS_JSON`
   - Value: Paste the entire JSON (including braces)

The server code already handles this - it checks for the JSON env var first.

### 2E: Deploy

1. Click "Create Web Service"
2. Wait for deployment (3-5 minutes)
3. Note your URL: `https://chugr-crm-api.onrender.com`

### 2F: Test the Backend

Visit `https://chugr-crm-api.onrender.com/api/health` in your browser. You should see:
```json
{"status":"ok","timestamp":"..."}
```

---

## Step 3: Deploy Frontend to Vercel

### 3A: Create Vercel Account

1. Go to [vercel.com](https://vercel.com)
2. Sign up with GitHub
3. Authorize Vercel

### 3B: Import Project

1. Click "Add New..." → "Project"
2. Find and import `chugr-crm`
3. Configure:
   - **Framework Preset:** Vite
   - **Root Directory:** `client`

### 3C: Add Environment Variables

Click "Environment Variables" and add:

```
VITE_API_URL=https://chugr-crm-api.onrender.com
VITE_GOOGLE_MAPS_KEY=your_google_maps_api_key
```

### 3D: Deploy

1. Click "Deploy"
2. Wait for build (1-2 minutes)
3. Note your URL: `https://chugr-crm.vercel.app`

---

## Step 4: Configure Google APIs for Production

### 4A: Update API Key Restrictions

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to "APIs & Services" → "Credentials"
3. Click on your API key
4. Under "Website restrictions", add:
   - `https://chugr-crm.vercel.app/*`
   - `https://*.vercel.app/*` (for preview deployments)
5. Save

### 4B: Update CORS (Already Configured)

The backend already allows your Vercel domain. If you use a custom domain later, update `server/index.js`.

---

## Step 5: Set Up Custom Domain (Optional)

### For Vercel (Frontend)

1. In Vercel dashboard, go to your project
2. Click "Settings" → "Domains"
3. Add your domain (e.g., `crm.chugr.com`)
4. Follow DNS instructions

### For Render (Backend)

1. In Render dashboard, go to your service
2. Click "Settings" → scroll to "Custom Domains"
3. Add your domain (e.g., `api.chugr.com`)
4. Update DNS records as shown

Then update your Vercel environment variable:
```
VITE_API_URL=https://api.chugr.com
```

---

## Maintenance & Updates

### Deploying Updates

```bash
# Make your changes locally
git add .
git commit -m "Description of changes"
git push
```

Both Vercel and Render auto-deploy on push to `main`.

### Checking Logs

**Render (Backend):**
- Go to your service → "Logs" tab
- Real-time server logs appear here

**Vercel (Frontend):**
- Go to your project → "Deployments"
- Click a deployment → "Functions" tab

### Database Backups

Your data is in Google Sheets, so:
1. Open your Google Sheet
2. File → Download → Microsoft Excel (.xlsx)
3. Save somewhere safe

Recommend doing this weekly.

---

## Troubleshooting Production Issues

### "CORS Error" in Browser

1. Check `VITE_API_URL` is correct in Vercel
2. Make sure it has `https://` prefix
3. No trailing slash

### "502 Bad Gateway" from Render

1. Check Render logs for errors
2. Verify all environment variables are set
3. Make sure `GOOGLE_CREDENTIALS_JSON` is valid JSON

### "Map Not Loading"

1. Check API key restrictions include your Vercel domain
2. Enable Maps JavaScript API in Google Cloud
3. Check browser console for specific errors

### "Sheets API Error"

1. Verify `GOOGLE_SHEETS_ID` is correct
2. Check Sheet is shared with service account
3. Verify `GOOGLE_CREDENTIALS_JSON` is complete

### Free Tier Limitations

**Render Free Tier:**
- Spins down after 15 min inactivity
- First request after sleep takes ~30 seconds
- 750 hours/month (plenty for one service)

**Vercel Free Tier:**
- 100GB bandwidth/month
- Unlimited deployments
- More than enough for personal use

---

## Cost Summary

| Service | Free Tier | Paid (if needed) |
|---------|-----------|------------------|
| Vercel | Unlimited for personal | $20/mo for team |
| Render | 750 hours/month | $7/mo for always-on |
| Google Sheets | Free | Free |
| Google Places | $200/mo credit | ~$0.03/search after |
| Google Maps | $200/mo credit | Included above |

**Bottom line:** You can run this completely free until you're doing thousands of store searches per month.

---

## Security Checklist

- [ ] Changed default `APP_PASSWORD` to something secure
- [ ] API keys restricted to your domains only
- [ ] GitHub repo is private
- [ ] Google Sheet only shared with service account
- [ ] Not committing `.env` files to git

---

## Next Steps After Deployment

1. ✅ Test all forms work
2. ✅ Test map loads and shows pins
3. ✅ Test Google Places search finds stores
4. ✅ Check data appears in Google Sheet
5. ✅ Share the URL with your spouse!

---

Need help? Check the main README.md for troubleshooting tips.
