# Social Media Video Scheduler

A premium, highly-interactive full-stack application that uploads multiple videos, sets a scheduling interval, and automatically publishes them to **YouTube**, **Instagram**, **Facebook**, and **Reddit** sequentially.

## Features
- **Upload Hub**: Drag and drop multiple videos, configure descriptions, subreddits, tags, and settings for each platform.
- **Queue Manager**: Live countdown timers, play/pause queue logic, drag-and-drop or push-button queue sorting, and "Post Now" overrides.
- **Interactive History**: View simulated post cards (representing real mobile/web platform UI layouts) with simulated metrics.
- **Developer Settings**: Enter actual API credentials to swap between Simulated Mode and production Live Posting.

## Setup Instructions

1. Ensure you have **Node.js** (v18+) installed.
2. From this folder (`C:\Users\ojastejas\.gemini\antigravity\scratch\social-video-scheduler`), run the following command to install all dependencies:
   ```bash
   npm run install:all
   ```
3. Run the development environment:
   ```bash
   npm run dev
   ```
   This will start both the Express backend and the Vite + React frontend concurrently!
4. Open the frontend in your browser (usually `http://localhost:5173`).

## API Key & Developer Portal Guides

### 1. YouTube Data API v3
- Go to [Google Cloud Console](https://console.cloud.google.com/).
- Create a project and enable the **YouTube Data API v3**.
- Configure the **OAuth Consent Screen** (Desktop application or Web app).
- Create credentials: **OAuth Client ID** and download the `client_secrets.json`, or configure an OAuth token.

### 2. Reddit API
- Go to [Reddit Prefs Apps](https://www.reddit.com/prefs/apps).
- Click **"are you a developer? create another app..."** at the bottom.
- Select **"script"**. Set redirect URI to `http://localhost:8080` (or `http://localhost:5173`).
- Copy the **Client ID** (under "personal use script") and the **Client Secret**.
- You will also need your Reddit username and password.

### 3. Meta (Instagram & Facebook) API
- Go to [Meta for Developers](https://developers.facebook.com/).
- Create an app of type **Business** or **Other**.
- Add the **Facebook Login for Business** and **Instagram Graph API** products.
- Link your Instagram Business account to a Facebook Page.
- Use the **Graph API Explorer** to generate a **Page Access Token** with permissions: `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`.
