# ChugR CRM - Complete Beginner's Setup Guide
## No Coding Experience Required! 🎉

This guide will walk you through EVERY click. Estimated time: 45-60 minutes.

---

## PART 1: Install the Tools You Need (15 minutes)

### Step 1.1: Install Node.js

Node.js is the "engine" that runs your app. Think of it like installing Microsoft Office before you can open Word documents.

1. Open your web browser
2. Go to: **https://nodejs.org**
3. You'll see two green download buttons. Click the one that says **"LTS"** (it's the more stable version)
4. A file will download (probably to your Downloads folder)
5. **Windows**: Double-click the downloaded file, click "Next" through all the screens, then "Install"
6. **Mac**: Double-click the downloaded file, drag Node.js to your Applications folder
7. When it's done, restart your computer (just to be safe)

**How to verify it worked:**
- **Windows**: Press the Windows key, type "cmd", press Enter. A black window opens. Type `node --version` and press Enter. You should see a number like "v20.11.0"
- **Mac**: Press Cmd+Space, type "terminal", press Enter. Type `node --version` and press Enter. You should see a number.

If you see a number, you're good! Close that window.

---

### Step 1.2: Install Visual Studio Code (Your Code Editor)

This is like Microsoft Word, but for code. You won't write code, but you'll use it to edit some settings.

1. Go to: **https://code.visualstudio.com**
2. Click the big blue "Download" button
3. Install it just like you installed Node.js
4. Open Visual Studio Code after installation

---

### Step 1.3: Download and Open the ChugR CRM Project

1. Download the **chugr-crm.zip** file (you should already have this)
2. Find it in your Downloads folder
3. **Windows**: Right-click the zip file → "Extract All" → Click "Extract"
4. **Mac**: Double-click the zip file (it auto-extracts)
5. You now have a folder called **chugr-crm**
6. Move this folder to your Desktop (makes it easy to find)

**Open it in VS Code:**
1. Open Visual Studio Code
2. Click "File" → "Open Folder"
3. Navigate to your Desktop, select the **chugr-crm** folder, click "Open"
4. You should see a list of files and folders on the left side

---

## PART 2: Set Up Google Cloud (20 minutes)

This is the most complex part, but I'll guide you through every click.

### Step 2.1: Create a Google Cloud Account

1. Go to: **https://console.cloud.google.com**
2. Sign in with your regular Google/Gmail account
3. If it asks you to agree to terms, click "Agree and Continue"
4. You might see a welcome popup - just close it

---

### Step 2.2: Create a New Project

1. Look at the very top of the page. You'll see "Google Cloud" logo, then next to it there's usually text like "Select a project" with a dropdown arrow
2. Click that dropdown arrow
3. A popup appears. Click **"NEW PROJECT"** (top right of the popup)
4. For "Project name", type: **ChugR CRM**
5. Leave everything else as-is
6. Click **"CREATE"**
7. Wait about 30 seconds for it to create
8. Click the dropdown again and select your new "ChugR CRM" project

---

### Step 2.3: Enable the Google Sheets API

1. At the top of the page, there's a search bar. Click it.
2. Type: **Google Sheets API**
3. Click on "Google Sheets API" in the results (it has a green sheets icon)
4. Click the big blue **"ENABLE"** button
5. Wait for it to enable (few seconds)

---

### Step 2.4: Enable the Google Drive API

1. Click the search bar at the top again
2. Type: **Google Drive API**
3. Click on "Google Drive API" in the results
4. Click the blue **"ENABLE"** button

---

### Step 2.5: Enable the Places API (for finding stores on the map)

1. Click the search bar at the top again
2. Type: **Places API**
3. Click on "Places API" (NOT "Places API (New)")
4. Click the blue **"ENABLE"** button

---

### Step 2.6: Enable the Maps JavaScript API

1. Search for: **Maps JavaScript API**
2. Click on it
3. Click **"ENABLE"**

---

### Step 2.7: Create a Service Account (This lets your app talk to Google)

1. On the left side of the screen, look for a menu icon (three horizontal lines ☰)
2. Click it to open the menu
3. Scroll down and click **"APIs & Services"**
4. Click **"Credentials"**
5. Near the top, click **"+ CREATE CREDENTIALS"**
6. Select **"Service account"**
7. For "Service account name", type: **chugr-sheets**
8. Click **"CREATE AND CONTINUE"**
9. For "Select a role", click the dropdown, then:
   - Type "Editor" in the search box
   - Select **"Editor"** (under "Basic")
10. Click **"CONTINUE"**
11. Click **"DONE"**

---

### Step 2.8: Download Your Secret Key File

1. You should see your new service account listed (something like "chugr-sheets@chugr-crm.iam.gserviceaccount.com")
2. Click on it
3. Click the **"KEYS"** tab at the top
4. Click **"ADD KEY"** → **"Create new key"**
5. Make sure **"JSON"** is selected
6. Click **"CREATE"**
7. A file downloads automatically! This is your secret key. Keep it safe!
8. Find the downloaded file (it has a long name ending in .json)
9. **RENAME** this file to exactly: **google-credentials.json**
10. Move this file into your **chugr-crm/server** folder on your Desktop

---

### Step 2.9: Create an API Key (for maps and finding stores)

1. Go back to the Credentials page (APIs & Services → Credentials)
2. Click **"+ CREATE CREDENTIALS"** again
3. Select **"API key"**
4. A popup shows your new API key (a long string of letters and numbers)
5. **COPY THIS KEY** - select it all, right-click, copy (or Ctrl+C / Cmd+C)
6. Paste it somewhere safe temporarily (like a notes app)
7. Click **"CLOSE"**

**Secure your API key (recommended):**
1. Click on the API key you just created (it's listed on the page)
2. Under "API restrictions", select "Restrict key"
3. Check these APIs: Maps JavaScript API, Places API, Geocoding API
4. Click **"SAVE"**

---

## PART 3: Create Your Google Sheet Database (5 minutes)

### Step 3.1: Create the Sheet

1. Go to: **https://sheets.google.com**
2. Click the big **"+"** or "Blank" to create a new spreadsheet
3. Click on "Untitled spreadsheet" at the top left
4. Rename it to: **ChugR CRM Database**

---

### Step 3.2: Get Your Sheet ID

1. Look at the URL in your browser. It looks something like:
   `https://docs.google.com/spreadsheets/d/1ABC123XYZ789.../edit`
2. The Sheet ID is the long random part between `/d/` and `/edit`
3. In the example above, it would be: `1ABC123XYZ789...`
4. **COPY this ID** and save it somewhere (you'll need it soon)

---

### Step 3.3: Share the Sheet with Your Service Account

1. In your Google Sheet, click the green **"Share"** button (top right)
2. Now you need your service account email. Find it by:
   - Open the **google-credentials.json** file you downloaded earlier
   - You can open it with VS Code or Notepad
   - Look for the line that says `"client_email":`
   - Copy the email address (it looks like: `chugr-sheets@chugr-crm.iam.gserviceaccount.com`)
3. Back in Google Sheets, paste that email in the "Add people" box
4. Make sure it says **"Editor"** (not "Viewer")
5. **UNCHECK** the "Notify people" box
6. Click **"Share"**

---

## PART 4: Configure Your App (10 minutes)

### Step 4.1: Create the Server Settings File

1. In VS Code, look at the left sidebar with your files
2. Click on the **"server"** folder to expand it
3. You should see a file called **.env.example**
4. Right-click on **.env.example**
5. Click **"Copy"**
6. Right-click in the empty space below the files
7. Click **"Paste"**
8. You now have a copy. Right-click on the copy and click **"Rename"**
9. Name it exactly: **.env** (yes, just ".env" with nothing before the dot)
10. Double-click the new **.env** file to open it
11. Edit these lines (replace the placeholder text with your actual values):

```
GOOGLE_SHEETS_ID=paste_your_sheet_id_here
GOOGLE_PLACES_API_KEY=paste_your_api_key_here
APP_PASSWORD=pick_a_password_you_will_remember
```

For example, if your sheet ID is "1ABC123XYZ" and your API key is "AIza...", it would look like:
```
GOOGLE_SHEETS_ID=1ABC123XYZ
GOOGLE_PLACES_API_KEY=AIzaSyB...your_full_key
APP_PASSWORD=ChugR2024!
```

12. Press **Ctrl+S** (Windows) or **Cmd+S** (Mac) to save

---

### Step 4.2: Create the Client Settings File

1. In VS Code, click on the **"client"** folder in the left sidebar
2. Find **.env.example**
3. Copy it (right-click → Copy)
4. Paste it
5. Rename the copy to: **.env**
6. Double-click to open it
7. Edit it to look like this:

```
VITE_API_URL=
VITE_GOOGLE_MAPS_KEY=paste_your_same_api_key_here
```

8. Save the file (Ctrl+S or Cmd+S)

---

## PART 5: Run Your App! (5 minutes)

### Step 5.1: Open Terminal in VS Code

1. In VS Code, click **"Terminal"** in the top menu
2. Click **"New Terminal"**
3. A panel opens at the bottom of VS Code - this is where you'll type commands

---

### Step 5.2: Install Dependencies

Type this command and press Enter:
```
npm install
```

Wait for it to finish (might take 1-2 minutes). You'll see lots of text scrolling.

Then type:
```
cd server && npm install && cd ..
```
Press Enter and wait.

Then type:
```
cd client && npm install && cd ..
```
Press Enter and wait.

---

### Step 5.3: Set Up Your Database

Type this command and press Enter:
```
cd server && npm run init-sheets && cd ..
```

This creates the tabs in your Google Sheet and adds some test data. You should see green checkmarks if it worked!

**Go check your Google Sheet** - you should now see tabs at the bottom: Profiles, Reachouts, Sales, Colleges

---

### Step 5.4: Start the App!

Type this command and press Enter:
```
npm run dev
```

You'll see some text appear. Look for lines that say something like:
- "Server running on port 3001"
- "Local: http://localhost:5173"

---

### Step 5.5: Open Your CRM!

1. Open your web browser (Chrome, Firefox, Safari, etc.)
2. Go to: **http://localhost:5173**
3. You should see the ChugR login page!
4. Enter the password you set in the .env file
5. Click "Sign In"

🎉 **CONGRATULATIONS!** Your CRM is running!

---

## PART 6: How to Use Your CRM

### Logging a Reachout (Contact)
1. Click "Log Reachout" button
2. Type a store name to search existing profiles, or create a new one
3. Fill in the details of your visit/call
4. Click "Save Reachout"

### Logging a Sale
1. Click "Log Sale" button
2. Select the customer
3. Enter units sold and details
4. Click "Log Sale"

### Finding Stores Near Colleges (The Cool Feature!)
1. Click "Map" in the navigation
2. Click on any purple college marker
3. Select a radius (5, 10, 15, 20, or 25 miles)
4. Click "Search Stores"
5. Select the stores you want to add as leads
6. Click "Create Leads" to add them all at once!

### Viewing Reports
1. Click "Reports" in the navigation
2. Use the tabs to switch between Sales Report, Reachout Analytics, and Stale Leads

---

## Stopping and Restarting Your App

### To Stop:
1. Click in the Terminal at the bottom of VS Code
2. Press **Ctrl+C** (Windows) or **Cmd+C** (Mac)
3. You might need to press it twice

### To Start Again (any time you want to use the app):
1. Open VS Code
2. Open your chugr-crm folder (File → Open Folder)
3. Open Terminal (Terminal → New Terminal)
4. Type: `npm run dev`
5. Open http://localhost:5173 in your browser

---

## Troubleshooting Common Issues

### "Command not found" error
- Make sure you installed Node.js and restarted your computer
- Try closing and reopening VS Code

### "Cannot find module" error
- Run `npm install` again
- Make sure you're in the right folder (should say "chugr-crm" in the terminal)

### Google Sheets errors
- Double-check your Sheet ID is correct in the .env file
- Make sure you shared the sheet with your service account email
- Make sure the email has "Editor" access (not just "Viewer")

### Map not showing stores
- Check that your API key is correct in both .env files
- Make sure you enabled all the required APIs in Google Cloud

### Login not working
- Check that APP_PASSWORD in server/.env matches what you're typing
- Make sure you saved the .env file after editing

---

## Need Help?

If you get stuck, take a screenshot of:
1. The error message you see
2. Your terminal output

And share it - I'll help you figure it out!

---

## What's Next?

Once you've got this running locally and you're comfortable with it, I can help you:
1. **Deploy it to the internet** so you can access it from your phone or anywhere
2. **Add AI-powered querying** (Phase 3) so you can ask questions in plain English

Good luck! You've got this! 💪
