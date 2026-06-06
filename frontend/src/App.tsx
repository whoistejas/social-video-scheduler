import { useState, useEffect } from 'react';
import { VideoUploader } from './components/VideoUploader';
import { ActiveQueue } from './components/ActiveQueue';
import { HistoryLog } from './components/HistoryLog';
import { SettingsPanel } from './components/SettingsPanel';

interface QueueItem {
  id: string;
  fileName: string;
  videoPath: string;
  videoUrl: string;
  size: number;
  addedAt: string;
  platforms: Array<{
    name: string;
    title?: string;
    description?: string;
    caption?: string;
    subreddit?: string;
  }>;
}

interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  platform: string;
}

interface APIKeys {
  youtube: { clientId: string; clientSecret: string; refreshToken: string };
  reddit: { clientId: string; clientSecret: string; username: string; password: string };
  meta: { instagramPageId: string; facebookPageId: string; pageAccessToken: string };
}

interface Settings {
  intervalMinutes: number;
  isEnabled: boolean;
  mode: 'simulated' | 'production';
  nextPostTime: string | null;
  apiKeys: APIKeys;
}

function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'upload' | 'queue' | 'history' | 'settings'>('dashboard');
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [settings, setSettings] = useState<Settings>({
    intervalMinutes: 60,
    isEnabled: false,
    mode: 'simulated',
    nextPostTime: null,
    apiKeys: {
      youtube: { clientId: '', clientSecret: '', refreshToken: '' },
      reddit: { clientId: '', clientSecret: '', username: '', password: '' },
      meta: { instagramPageId: '', facebookPageId: '', pageAccessToken: '' }
    }
  });
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Synchronize state with Node backend
  const fetchState = async () => {
    try {
      const response = await fetch('http://localhost:8080/api/state');
      if (!response.ok) throw new Error('API server unreachable.');
      const data = await response.json();
      setQueue(data.queue || []);
      setHistory(data.history || []);
      setSettings(data.settings || {});
      setLogs(data.logs || []);
    } catch (err) {
      console.error('Error fetching state from scheduler backend:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
    // Start periodic polling every 3 seconds to keep timers/logs in sync!
    const pollId = setInterval(fetchState, 3000);
    return () => clearInterval(pollId);
  }, []);

  // Action Dispatchers

  const handleToggleScheduler = async (enabled: boolean) => {
    try {
      const response = await fetch('http://localhost:8080/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isEnabled: enabled })
      });
      if (response.ok) fetchState();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveQueueItem = async (id: string) => {
    try {
      const response = await fetch(`http://localhost:8080/api/queue/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) fetchState();
    } catch (err) {
      console.error(err);
    }
  };

  const handleReorderQueue = async (newOrderIds: string[]) => {
    try {
      const response = await fetch('http://localhost:8080/api/queue/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newOrderIds })
      });
      if (response.ok) fetchState();
    } catch (err) {
      console.error(err);
    }
  };

  const handlePostNowItem = async (id: string) => {
    try {
      const response = await fetch(`http://localhost:8080/api/queue/post-now/${id}`, {
        method: 'POST'
      });
      if (response.ok) {
        alert('Item dispatched for manual publication successfully!');
        fetchState();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleIntervalChange = async (minutes: number) => {
    try {
      const response = await fetch('http://localhost:8080/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intervalMinutes: minutes })
      });
      if (response.ok) fetchState();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveSettings = async (updatedSettings: Partial<Settings>) => {
    try {
      const response = await fetch('http://localhost:8080/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSettings)
      });
      if (response.ok) fetchState();
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const handleClearHistory = async () => {
    try {
      const response = await fetch('http://localhost:8080/api/history/clear', { method: 'POST' });
      if (response.ok) fetchState();
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearLogs = async () => {
    try {
      const response = await fetch('http://localhost:8080/api/logs/clear', { method: 'POST' });
      if (response.ok) fetchState();
    } catch (err) {
      console.error(err);
    }
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', width: '100vw', height: '100vh', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(139,92,246,0.15)', borderTopColor: 'var(--accent-purple)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        <span style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>Synchronizing Background Scheduler...</span>
      </div>
    );
  }

  return (
    <div className="dashboard-grid">
      
      {/* Sidebar Navigation Panel */}
      <aside style={{ background: 'var(--bg-dark-accent)', borderRight: '1px solid var(--border-color)', padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: '30px' }}>
        
        {/* Brand Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0 8px' }}>
          <span style={{
            fontSize: '1.5rem',
            background: 'linear-gradient(135deg, var(--accent-purple), var(--accent-cyan))',
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 800,
            boxShadow: '0 0 15px var(--accent-purple-glow)'
          }}>
            V
          </span>
          <div>
            <h1 style={{ fontSize: '1.2rem', fontWeight: 800, letterSpacing: '0.5px' }}>VECTRA</h1>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '1px' }}>Social Engine</span>
          </div>
        </div>

        {/* Navigation Buttons */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`btn-secondary`}
            style={{
              justifyContent: 'flex-start',
              border: 'none',
              background: activeTab === 'dashboard' ? 'rgba(255,255,255,0.04)' : 'transparent',
              color: activeTab === 'dashboard' ? '#fff' : 'var(--text-secondary)',
              fontWeight: activeTab === 'dashboard' ? 600 : 400
            }}
          >
            📊 Dashboard
          </button>
          <button
            onClick={() => setActiveTab('upload')}
            className={`btn-secondary`}
            style={{
              justifyContent: 'flex-start',
              border: 'none',
              background: activeTab === 'upload' ? 'rgba(255,255,255,0.04)' : 'transparent',
              color: activeTab === 'upload' ? '#fff' : 'var(--text-secondary)',
              fontWeight: activeTab === 'upload' ? 600 : 400
            }}
          >
            📤 Upload Hub
          </button>
          <button
            onClick={() => setActiveTab('queue')}
            className={`btn-secondary`}
            style={{
              justifyContent: 'flex-start',
              border: 'none',
              background: activeTab === 'queue' ? 'rgba(255,255,255,0.04)' : 'transparent',
              color: activeTab === 'queue' ? '#fff' : 'var(--text-secondary)',
              fontWeight: activeTab === 'queue' ? 600 : 400
            }}
          >
            📋 Queue Manager
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`btn-secondary`}
            style={{
              justifyContent: 'flex-start',
              border: 'none',
              background: activeTab === 'history' ? 'rgba(255,255,255,0.04)' : 'transparent',
              color: activeTab === 'history' ? '#fff' : 'var(--text-secondary)',
              fontWeight: activeTab === 'history' ? 600 : 400
            }}
          >
            📜 Mock Logs & Feed
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`btn-secondary`}
            style={{
              justifyContent: 'flex-start',
              border: 'none',
              background: activeTab === 'settings' ? 'rgba(255,255,255,0.04)' : 'transparent',
              color: activeTab === 'settings' ? '#fff' : 'var(--text-secondary)',
              fontWeight: activeTab === 'settings' ? 600 : 400
            }}
          >
            ⚙️ APIs & Settings
          </button>
        </nav>

        {/* Global Scheduler status indicator in sidebar */}
        <div className="glass-card" style={{ padding: '12px 14px', borderRadius: '12px', fontSize: '0.8rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span>Engine Mode</span>
            <span style={{ fontWeight: 600, color: settings.mode === 'simulated' ? 'var(--accent-cyan)' : 'var(--accent-green)' }}>
              {settings.mode.toUpperCase()}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Ticker Running</span>
            <span className={`pulse-indicator ${settings.isEnabled ? 'green' : 'red'}`} />
          </div>
        </div>

      </aside>

      {/* Main Panel Area */}
      <main style={{ padding: '36px', overflowY: 'auto' }}>
        
        {/* TAB 1: DASHBOARD MAIN PAGE */}
        {activeTab === 'dashboard' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
            
            {/* Greeting */}
            <div>
              <h2 style={{ fontSize: '1.8rem', fontWeight: 800 }}>Welcome to your Video Distribution Hub</h2>
              <p style={{ color: 'var(--text-secondary)', marginTop: '4px', fontSize: '0.95rem' }}>
                Manage auto-publishing of reels across major platforms sequentially from a background queue.
              </p>
            </div>

            {/* Quick Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
              
              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Active Queue</span>
                <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-purple)' }}>{queue.length}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Staged releases</span>
              </div>

              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Published Records</span>
                <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-green)' }}>{history.length}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Social posts finished</span>
              </div>

              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Frequency Period</span>
                <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-cyan)' }}>{settings.intervalMinutes}m</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Every {settings.intervalMinutes} minutes</span>
              </div>

              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Daemon Status</span>
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: settings.isEnabled ? 'var(--accent-green)' : 'var(--accent-red)', display: 'flex', alignItems: 'center', gap: '6px', height: '100%', paddingTop: '10px' }}>
                  <span className={`pulse-indicator ${settings.isEnabled ? 'green' : 'red'}`} />
                  {settings.isEnabled ? 'RUNNING' : 'PAUSED'}
                </span>
              </div>

            </div>

            {/* Layout Split: Quick Action & Live Info */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px', alignItems: 'start' }}>
              
              {/* Dashboard Queue Peek */}
              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>🎥 Queue Preview (Next 3)</h3>
                  <button onClick={() => setActiveTab('queue')} style={{ background: 'transparent', border: 'none', color: 'var(--accent-purple)', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}>
                    Manage Full Queue →
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {queue.length === 0 ? (
                    <div style={{ padding: '40px 10px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      No scheduled postings. Staging queue is vacant.
                    </div>
                  ) : (
                    queue.slice(0, 3).map((item, idx) => (
                      <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifySelf: 'stretch', padding: '10px', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: '10px', gap: '12px' }}>
                        <div style={{ width: '45px', height: '35px', borderRadius: '4px', background: '#000', overflow: 'hidden', flexShrink: 0 }}>
                          <video src={`http://localhost:8080${item.videoUrl}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
                        </div>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>{item.fileName}</span>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Staged platforms: {item.platforms.map(p => p.name.toUpperCase()).join(', ')}</div>
                        </div>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--accent-purple)' }}>Position #{idx + 1}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Fast Action Center */}
              <div className="glass-card glow-indigo" style={{ display: 'flex', flexDirection: 'column', gap: '14px', textAlign: 'center', padding: '24px 20px' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>⚡ Distribution Engine</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  Ensure your backend scheduler is running. While active, it will check the queue periodically and post the next video.
                </p>
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', margin: '8px 0' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{
                      flex: 1,
                      padding: '10px',
                      fontSize: '0.85rem',
                      background: settings.isEnabled ? 'rgba(239, 68, 68, 0.15)' : 'linear-gradient(135deg, var(--accent-purple), var(--accent-indigo))',
                      color: settings.isEnabled ? 'var(--accent-red)' : '#fff',
                      border: settings.isEnabled ? '1px solid rgba(239, 68, 68, 0.2)' : 'none',
                    }}
                    onClick={() => handleToggleScheduler(!settings.isEnabled)}
                  >
                    {settings.isEnabled ? '⏸ Pause Daemon' : '▶ Start Daemon'}
                  </button>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ width: '100%', padding: '10px', fontSize: '0.85rem' }}
                  onClick={() => setActiveTab('upload')}
                >
                  🚀 Upload New Video
                </button>
              </div>

            </div>

          </div>
        )}

        {/* TAB 2: UPLOAD HUB */}
        {activeTab === 'upload' && (
          <VideoUploader onUploadSuccess={() => { fetchState(); setActiveTab('queue'); }} />
        )}

        {/* TAB 3: QUEUE MANAGER */}
        {activeTab === 'queue' && (
          <ActiveQueue
            queue={queue}
            settings={settings}
            onToggleScheduler={handleToggleScheduler}
            onRemoveItem={handleRemoveQueueItem}
            onReorderQueue={handleReorderQueue}
            onPostNow={handlePostNowItem}
            onIntervalChange={handleIntervalChange}
          />
        )}

        {/* TAB 4: HISTORY AND LOGS */}
        {activeTab === 'history' && (
          <HistoryLog history={history} onClearHistory={handleClearHistory} />
        )}

        {/* TAB 5: APIS AND SETTINGS */}
        {activeTab === 'settings' && (
          <SettingsPanel
            settings={settings}
            onSaveSettings={handleSaveSettings}
            logs={logs}
            onClearLogs={handleClearLogs}
          />
        )}

      </main>

    </div>
  );
}

export default App;
