const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const { google } = require('googleapis');
const Snoowrap = require('snoowrap');

const app = express();
const PORT = process.env.PORT || 8080;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Setup file paths
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const DB_FILE = path.join(__dirname, 'database.json');

// Ensure uploads folder exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Serve uploaded videos statically
app.use('/uploads', express.static(UPLOADS_DIR));

// Setup Multer for video file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    // Accept only video formats
    const filetypes = /mp4|mov|avi|mkv|webm|3gp|flv/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only video files are allowed!'));
  },
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB limit for demo
});

// Database state management
let db = {
  queue: [],
  history: [],
  settings: {
    intervalMinutes: 60,
    isEnabled: false,
    mode: 'simulated', // 'simulated' or 'production'
    nextPostTime: null,
    apiKeys: {
      youtube: {
        clientId: '',
        clientSecret: '',
        refreshToken: ''
      },
      reddit: {
        clientId: '',
        clientSecret: '',
        username: '',
        password: ''
      },
      meta: {
        instagramPageId: '',
        facebookPageId: '',
        pageAccessToken: ''
      }
    }
  },
  logs: []
};

// Load database from file
function loadDatabase() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const rawData = fs.readFileSync(DB_FILE, 'utf8');
      db = JSON.parse(rawData);
      // Ensure properties exist
      if (!db.queue) db.queue = [];
      if (!db.history) db.history = [];
      if (!db.settings) db.settings = {};
      if (!db.logs) db.logs = [];
      if (!db.settings.apiKeys) {
        db.settings.apiKeys = {
          youtube: { clientId: '', clientSecret: '', refreshToken: '' },
          reddit: { clientId: '', clientSecret: '', username: '', password: '' },
          meta: { instagramPageId: '', facebookPageId: '', pageAccessToken: '' }
        };
      }
      console.log('Database loaded successfully.');
    } else {
      saveDatabase();
      console.log('New database created.');
    }
  } catch (err) {
    console.error('Error loading database, using default state:', err);
  }
}

// Save database to file
function saveDatabase() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving database:', err);
  }
}

// Helper to log scheduler activity
function addLog(message, type = 'info', platform = 'system') {
  const logEntry = {
    id: Date.now() + '-' + Math.random().toString(36).substr(2, 9),
    timestamp: new Date().toISOString(),
    message,
    type, // 'info', 'success', 'warning', 'error'
    platform // 'system', 'youtube', 'instagram', 'facebook', 'reddit'
  };
  db.logs.unshift(logEntry);
  if (db.logs.length > 200) db.logs.pop(); // keep last 200 logs
  saveDatabase();
}

loadDatabase();

// PLATFORM API INTEGRATIONS (Real Production Boilerplate)

// 1. YouTube Video Publisher
async function publishToYouTube(item, apiKeys) {
  const credentials = apiKeys.youtube;
  if (!credentials.clientId || !credentials.clientSecret || !credentials.refreshToken) {
    throw new Error('Missing YouTube OAuth client credentials or refresh token.');
  }

  const oauth2Client = new google.auth.OAuth2(
    credentials.clientId,
    credentials.clientSecret,
    'postmessage' // or authorized redirect uri
  );

  oauth2Client.setCredentials({
    refresh_token: credentials.refreshToken
  });

  const youtube = google.youtube({ version: 'v3', auth: oauth2Client });
  const platformSettings = item.platforms.find(p => p.name === 'youtube');
  if (!platformSettings) return null;

  addLog('Starting YouTube video upload to production...', 'info', 'youtube');

  const response = await youtube.videos.insert({
    part: 'snippet,status',
    requestBody: {
      snippet: {
        title: platformSettings.title || 'Scheduled Video',
        description: platformSettings.description || '',
        tags: platformSettings.tags ? platformSettings.tags.split(',').map(t => t.trim()) : []
      },
      status: {
        privacyStatus: platformSettings.privacy || 'private', // public, private, unlisted
        selfDeclaredMadeForKids: false
      }
    },
    media: {
      body: fs.createReadStream(item.videoPath)
    }
  });

  addLog(`Successfully published video to YouTube! ID: ${response.data.id}`, 'success', 'youtube');
  return `https://www.youtube.com/watch?v=${response.data.id}`;
}

// 2. Reddit Video/Link Publisher
async function publishToReddit(item, apiKeys) {
  const credentials = apiKeys.reddit;
  if (!credentials.clientId || !credentials.clientSecret || !credentials.username || !credentials.password) {
    throw new Error('Missing Reddit API credentials.');
  }

  const r = new Snoowrap({
    userAgent: 'SocialVideoScheduler/1.0 by Antigravity',
    clientId: credentials.clientId,
    clientSecret: credentials.clientSecret,
    username: credentials.username,
    password: credentials.password
  });

  const platformSettings = item.platforms.find(p => p.name === 'reddit');
  if (!platformSettings) return null;

  addLog(`Submitting post to Reddit subreddit r/${platformSettings.subreddit}...`, 'info', 'reddit');

  // Reddit's programmatic video upload is very complex (requires media uploads via AWS S3).
  // Standard scripts post the video as a hosted media url, or upload via link.
  // Here we implement posting a link to the self-hosted video as an elegant solution,
  // or submitting a text post with the video reference, or a placeholder submit.
  // For full fidelity, we submit a video link post.
  const hostUrl = `http://localhost:${PORT}/uploads/${path.basename(item.videoPath)}`;
  
  const post = await r.getSubreddit(platformSettings.subreddit).submitLink({
    title: platformSettings.title || 'Scheduled Video',
    url: hostUrl,
    nsfw: platformSettings.nsfw || false,
    spoiler: platformSettings.spoiler || false
  });

  addLog(`Successfully published post to Reddit! Link: ${post.url}`, 'success', 'reddit');
  return `https://reddit.com${post.permalink}`;
}

// 3. Meta (Instagram Reels / Facebook Video) Publisher
async function publishToMeta(item, apiKeys) {
  const credentials = apiKeys.meta;
  if (!credentials.pageAccessToken) {
    throw new Error('Missing Meta Page Access Token.');
  }

  const hostUrl = `http://localhost:${PORT}/uploads/${path.basename(item.videoPath)}`;
  const links = {};

  // Find Instagram settings
  const instaSettings = item.platforms.find(p => p.name === 'instagram');
  if (instaSettings && credentials.instagramPageId) {
    try {
      addLog('Uploading Reels video to Instagram...', 'info', 'instagram');
      
      // Step 1: Initialize container
      const initUrl = `https://graph.facebook.com/v19.0/${credentials.instagramPageId}/media`;
      const initRes = await axios.post(initUrl, {
        media_type: 'REELS',
        video_url: hostUrl,
        caption: instaSettings.caption || '',
        access_token: credentials.pageAccessToken
      });

      const containerId = initRes.data.id;
      addLog(`Reels container initialized (ID: ${containerId}). Waiting for processing...`, 'info', 'instagram');

      // Step 2: Poll container status until ready
      let isReady = false;
      let checkAttempts = 0;
      while (!isReady && checkAttempts < 10) {
        await new Promise(resolve => setTimeout(resolve, 10000)); // wait 10s between checks
        const statusRes = await axios.get(`https://graph.facebook.com/v19.0/${containerId}`, {
          params: {
            fields: 'status_code,status',
            access_token: credentials.pageAccessToken
          }
        });
        const code = statusRes.data.status_code;
        if (code === 'FINISHED') {
          isReady = true;
        } else if (code === 'ERROR') {
          throw new Error(`Instagram processing error: ${statusRes.data.status}`);
        } else {
          checkAttempts++;
          addLog(`Instagram processing status: ${code}. Retrying...`, 'info', 'instagram');
        }
      }

      if (!isReady) {
        throw new Error('Instagram video processing timed out (exceeded 100s).');
      }

      // Step 3: Publish container
      const pubUrl = `https://graph.facebook.com/v19.0/${credentials.instagramPageId}/media_publish`;
      const pubRes = await axios.post(pubUrl, {
        creation_id: containerId,
        access_token: credentials.pageAccessToken
      });

      addLog(`Instagram Reels published successfully! Media ID: ${pubRes.data.id}`, 'success', 'instagram');
      links.instagram = `https://www.instagram.com/p/${pubRes.data.id}`;
    } catch (err) {
      const errMsg = err.response?.data?.error?.message || err.message;
      addLog(`Instagram Posting Failed: ${errMsg}`, 'error', 'instagram');
    }
  }

  // Find Facebook settings
  const fbSettings = item.platforms.find(p => p.name === 'facebook');
  if (fbSettings && credentials.facebookPageId) {
    try {
      addLog('Uploading video to Facebook Page Feed...', 'info', 'facebook');

      // Facebook Video Publishing (Meta Graph API)
      const fbUrl = `https://graph.facebook.com/v19.0/${credentials.facebookPageId}/videos`;
      const fbRes = await axios.post(fbUrl, {
        description: fbSettings.caption || '',
        title: fbSettings.title || '',
        file_url: hostUrl,
        access_token: credentials.pageAccessToken
      });

      addLog(`Facebook video published successfully! Video ID: ${fbRes.data.id}`, 'success', 'facebook');
      links.facebook = `https://www.facebook.com/watch/?v=${fbRes.data.id}`;
    } catch (err) {
      const errMsg = err.response?.data?.error?.message || err.message;
      addLog(`Facebook Posting Failed: ${errMsg}`, 'error', 'facebook');
    }
  }

  return links;
}

// SCHEDULER BACKEND DAEMON CORE ENGINE

// Main publishing executor
async function processQueueItem(item) {
  addLog(`Processing queue item: "${item.fileName}" for publishing...`, 'info');
  const results = {
    postedAt: new Date().toISOString(),
    platforms: {}
  };

  const mode = db.settings.mode; // 'simulated' or 'production'

  // Iterate over configured platforms
  for (const plat of item.platforms) {
    const platName = plat.name;
    try {
      if (mode === 'simulated') {
        // Run Simulated Mode upload animation & log logs
        addLog(`[SIMULATION] Uploading "${item.fileName}" to ${platName.toUpperCase()}...`, 'info', platName);
        await new Promise(resolve => setTimeout(resolve, 2000)); // simulate latency
        
        let mockUrl = '';
        const randomId = Math.random().toString(36).substr(2, 11);
        if (platName === 'youtube') {
          mockUrl = `https://www.youtube.com/watch?v=${randomId}`;
        } else if (platName === 'instagram') {
          mockUrl = `https://www.instagram.com/reel/${randomId}`;
        } else if (platName === 'facebook') {
          mockUrl = `https://www.facebook.com/reel/${randomId}`;
        } else if (platName === 'reddit') {
          mockUrl = `https://reddit.com/r/${plat.subreddit || 'videos'}/comments/${randomId}`;
        }

        results.platforms[platName] = {
          success: true,
          url: mockUrl,
          details: plat
        };
        addLog(`[SIMULATION] Successfully posted to ${platName.toUpperCase()}! Link: ${mockUrl}`, 'success', platName);
      } else {
        // Run Real Mode API publishes
        if (platName === 'youtube') {
          const url = await publishToYouTube(item, db.settings.apiKeys);
          results.platforms.youtube = { success: true, url, details: plat };
        } else if (platName === 'reddit') {
          const url = await publishToReddit(item, db.settings.apiKeys);
          results.platforms.reddit = { success: true, url, details: plat };
        } else if (platName === 'instagram' || platName === 'facebook') {
          const links = await publishToMeta(item, db.settings.apiKeys);
          if (platName === 'instagram' && links.instagram) {
            results.platforms.instagram = { success: true, url: links.instagram, details: plat };
          }
          if (platName === 'facebook' && links.facebook) {
            results.platforms.facebook = { success: true, url: links.facebook, details: plat };
          }
        }
      }
    } catch (err) {
      addLog(`Failed to post to ${platName.toUpperCase()}: ${err.message}`, 'error', platName);
      results.platforms[platName] = {
        success: false,
        error: err.message,
        details: plat
      };
    }
  }

  // Save to history log
  const historyItem = {
    ...item,
    publishedAt: new Date().toISOString(),
    results,
    mode
  };
  db.history.unshift(historyItem);

  // Remove the video file from the uploads directory to save space once posted (optional, but let's keep it for mock previews)
  // If simulated mode, keep the files so they can be previewed in the frontend if needed.
}

// Background scheduler interval runner
function calculateNextPostTime() {
  if (!db.settings.isEnabled || db.queue.length === 0) {
    db.settings.nextPostTime = null;
  } else {
    const durationMs = db.settings.intervalMinutes * 60 * 1000;
    db.settings.nextPostTime = new Date(Date.now() + durationMs).toISOString();
  }
  saveDatabase();
}

let schedulerTimer = null;

function runSchedulerTick() {
  if (!db.settings.isEnabled || db.queue.length === 0) {
    return;
  }

  // If nextPostTime is somehow null but scheduler is running, set it
  if (!db.settings.nextPostTime) {
    calculateNextPostTime();
    return;
  }

  const now = Date.now();
  const nextTime = new Date(db.settings.nextPostTime).getTime();

  if (now >= nextTime) {
    // Timer triggered! Pull first item in queue
    const item = db.queue.shift();
    saveDatabase(); // save queue state immediately to avoid double firing

    // Fire process asynchronously
    processQueueItem(item)
      .then(() => {
        addLog(`Post queue processing finished.`, 'info');
        // Calculate the next run time
        calculateNextPostTime();
      })
      .catch(err => {
        addLog(`Queue item processing failed critically: ${err.message}`, 'error');
        calculateNextPostTime();
      });
  }
}

// Setup background interval checks (every 3 seconds)
function startSchedulerEngine() {
  if (schedulerTimer) clearInterval(schedulerTimer);
  schedulerTimer = setInterval(runSchedulerTick, 3000);
  console.log('Background scheduler engine initialized.');
}

startSchedulerEngine();

// REST API ROUTER ENDPOINTS

// 1. Get entire app state
app.get('/api/state', (req, res) => {
  res.json({
    queue: db.queue,
    history: db.history,
    settings: {
      intervalMinutes: db.settings.intervalMinutes,
      isEnabled: db.settings.isEnabled,
      mode: db.settings.mode,
      nextPostTime: db.settings.nextPostTime,
      // Send apiKeys state without exposing secrets directly if desired, 
      // but for absolute control, send them down.
      apiKeys: db.settings.apiKeys
    },
    logs: db.logs
  });
});

// 2. Upload video file & schedule
app.post('/api/upload', upload.single('video'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No video file provided.' });
    }

    const platformConfig = JSON.parse(req.body.platforms || '[]');
    if (platformConfig.length === 0) {
      // Clean up uploaded file
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'You must select at least one social media platform.' });
    }

    const newQueueItem = {
      id: Date.now() + '-' + Math.round(Math.random() * 1e9),
      fileName: req.file.originalname,
      videoPath: req.file.path,
      videoUrl: `/uploads/${req.file.filename}`,
      size: req.file.size,
      addedAt: new Date().toISOString(),
      platforms: platformConfig
    };

    db.queue.push(newQueueItem);

    // If scheduler is running and nextPostTime is not set, set it now
    if (db.settings.isEnabled && !db.settings.nextPostTime) {
      calculateNextPostTime();
    }

    addLog(`Uploaded video: "${req.file.originalname}" added to queue position #${db.queue.length}`, 'info');
    saveDatabase();

    res.json({ success: true, item: newQueueItem });
  } catch (err) {
    console.error('Upload API crash:', err);
    res.status(500).json({ error: err.message });
  }
});

// 3. Delete from queue
app.delete('/api/queue/:id', (req, res) => {
  const { id } = req.params;
  const index = db.queue.findIndex(item => item.id === id);

  if (index !== -1) {
    const item = db.queue[index];
    db.queue.splice(index, 1);

    // Delete actual file associated
    try {
      if (fs.existsSync(item.videoPath)) {
        fs.unlinkSync(item.videoPath);
      }
    } catch (err) {
      console.error('Error deleting video file:', err);
    }

    addLog(`Removed "${item.fileName}" from scheduling queue.`, 'info');

    // Recalculate schedule timer
    if (db.queue.length === 0) {
      db.settings.nextPostTime = null;
    }
    saveDatabase();
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Queue item not found.' });
  }
});

// 4. Update queue order (Re-ordering / Drag-and-drop)
app.post('/api/queue/reorder', (req, res) => {
  const { newOrderIds } = req.body;
  if (!Array.isArray(newOrderIds)) {
    return res.status(400).json({ error: 'Invalid queue order representation.' });
  }

  // Re-map the active queue based on supplied IDs
  const reorderedQueue = [];
  newOrderIds.forEach(id => {
    const found = db.queue.find(item => item.id === id);
    if (found) reorderedQueue.push(found);
  });

  // Append any missing items that weren't in newOrderIds
  db.queue.forEach(item => {
    if (!reorderedQueue.find(found => found.id === item.id)) {
      reorderedQueue.push(item);
    }
  });

  db.queue = reorderedQueue;
  addLog('Queue order re-arranged by user.', 'info');
  saveDatabase();
  res.json({ success: true, queue: db.queue });
});

// 5. Instantly post a queue item (Ignore timer)
app.post('/api/queue/post-now/:id', async (req, res) => {
  const { id } = req.params;
  const index = db.queue.findIndex(item => item.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Queue item not found.' });
  }

  const item = db.queue.splice(index, 1)[0];
  saveDatabase(); // Save immediately so scheduler does not double-fire

  addLog(`Manual bypass: Initiated immediate publishing for "${item.fileName}"`, 'info');

  try {
    // Process immediately inline
    await processQueueItem(item);
    // Recalculate scheduler's next post time since queue shifted
    calculateNextPostTime();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Update general settings
app.post('/api/settings', (req, res) => {
  const { intervalMinutes, isEnabled, mode, apiKeys } = req.body;

  let changedInterval = false;
  let changedStatus = false;

  if (typeof intervalMinutes === 'number' && intervalMinutes > 0) {
    if (db.settings.intervalMinutes !== intervalMinutes) {
      db.settings.intervalMinutes = intervalMinutes;
      changedInterval = true;
    }
  }

  if (typeof isEnabled === 'boolean') {
    if (db.settings.isEnabled !== isEnabled) {
      db.settings.isEnabled = isEnabled;
      changedStatus = true;
      addLog(`Scheduler toggled ${isEnabled ? 'ON' : 'OFF'}`, isEnabled ? 'success' : 'warning');
    }
  }

  if (mode && (mode === 'simulated' || mode === 'production')) {
    if (db.settings.mode !== mode) {
      db.settings.mode = mode;
      addLog(`Operation mode switched to: ${mode.toUpperCase()}`, 'info');
    }
  }

  if (apiKeys) {
    // Save platform credentials safely
    db.settings.apiKeys = {
      youtube: { ...db.settings.apiKeys.youtube, ...apiKeys.youtube },
      reddit: { ...db.settings.apiKeys.reddit, ...apiKeys.reddit },
      meta: { ...db.settings.apiKeys.meta, ...apiKeys.meta }
    };
    addLog('Developer API keys updated successfully.', 'success');
  }

  // Recalculate schedules based on mutations
  if (changedStatus || changedInterval) {
    calculateNextPostTime();
  }

  saveDatabase();
  res.json({ success: true, settings: db.settings });
});

// 7. Clear complete history log
app.post('/api/history/clear', (req, res) => {
  db.history = [];
  addLog('Published log history cleared by administrator.', 'info');
  saveDatabase();
  res.json({ success: true });
});

// 8. Clear all logs
app.post('/api/logs/clear', (req, res) => {
  db.logs = [];
  addLog('System transaction logs reset.', 'info');
  saveDatabase();
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`Express Scheduler Server is listening on http://localhost:${PORT}`);
});
