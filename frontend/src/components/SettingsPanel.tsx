import React, { useState } from 'react';

interface APIKeys {
  youtube: {
    clientId: string;
    clientSecret: string;
    refreshToken: string;
  };
  reddit: {
    clientId: string;
    clientSecret: string;
    username: string;
    password: string;
  };
  meta: {
    instagramPageId: string;
    facebookPageId: string;
    pageAccessToken: string;
  };
}

interface Settings {
  intervalMinutes: number;
  isEnabled: boolean;
  mode: 'simulated' | 'production';
  nextPostTime: string | null;
  apiKeys: APIKeys;
}

interface SettingsPanelProps {
  settings: Settings;
  onSaveSettings: (settings: Partial<Settings>) => Promise<void>;
  logs: any[];
  onClearLogs: () => Promise<void>;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onSaveSettings,
  logs,
  onClearLogs
}) => {
  const [mode, setMode] = useState<'simulated' | 'production'>(settings.mode);
  const [interval, setIntervalVal] = useState<number>(settings.intervalMinutes);
  
  // Local state for API keys to allow draft edits before saving
  const [ytClientId, setYtClientId] = useState(settings.apiKeys.youtube.clientId || '');
  const [ytClientSecret, setYtClientSecret] = useState(settings.apiKeys.youtube.clientSecret || '');
  const [ytRefreshToken, setYtRefreshToken] = useState(settings.apiKeys.youtube.refreshToken || '');

  const [redditClientId, setRedditClientId] = useState(settings.apiKeys.reddit.clientId || '');
  const [redditClientSecret, setRedditClientSecret] = useState(settings.apiKeys.reddit.clientSecret || '');
  const [redditUsername, setRedditUsername] = useState(settings.apiKeys.reddit.username || '');
  const [redditPassword, setRedditPassword] = useState(settings.apiKeys.reddit.password || '');

  const [metaInstaId, setMetaInstaId] = useState(settings.apiKeys.meta.instagramPageId || '');
  const [metaFbId, setMetaFbId] = useState(settings.apiKeys.meta.facebookPageId || '');
  const [metaToken, setMetaToken] = useState(settings.apiKeys.meta.pageAccessToken || '');

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      await onSaveSettings({
        mode,
        intervalMinutes: Number(interval),
        apiKeys: {
          youtube: {
            clientId: ytClientId,
            clientSecret: ytClientSecret,
            refreshToken: ytRefreshToken
          },
          reddit: {
            clientId: redditClientId,
            clientSecret: redditClientSecret,
            username: redditUsername,
            password: redditPassword
          },
          meta: {
            instagramPageId: metaInstaId,
            facebookPageId: metaFbId,
            pageAccessToken: metaToken
          }
        }
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      alert('Failed to save settings.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px', alignItems: 'start' }}>
      
      {/* Settings Form */}
      <form onSubmit={handleSubmit} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ color: 'var(--accent-purple)' }}>⚙️</span> App Settings & Developer APIs
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Configure operational schedule frequencies and platform API developer integrations.
          </p>
        </div>

        {/* Core Controls */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
              Execution Mode
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className={`btn-secondary`}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  fontSize: '0.85rem',
                  backgroundColor: mode === 'simulated' ? 'var(--accent-purple)' : 'transparent',
                  borderColor: mode === 'simulated' ? 'var(--accent-purple)' : 'var(--border-color)',
                  color: '#fff'
                }}
                onClick={() => setMode('simulated')}
              >
                🎮 Simulated
              </button>
              <button
                type="button"
                className={`btn-secondary`}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  fontSize: '0.85rem',
                  backgroundColor: mode === 'production' ? 'var(--accent-cyan)' : 'transparent',
                  borderColor: mode === 'production' ? 'var(--accent-cyan)' : 'var(--border-color)',
                  color: '#fff'
                }}
                onClick={() => setMode('production')}
              >
                ⚡ Live API
              </button>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
              Interval Timer
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="number"
                min="1"
                className="form-input"
                value={interval}
                onChange={(e) => setIntervalVal(Number(e.target.value))}
                style={{ flex: 1 }}
              />
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Minutes</span>
            </div>
          </div>
        </div>

        {mode === 'simulated' && (
          <div style={{ background: 'rgba(6, 182, 212, 0.08)', border: '1px solid rgba(6, 182, 212, 0.2)', padding: '12px 16px', borderRadius: '10px', fontSize: '0.85rem', color: '#a5f3fc', lineHeight: 1.4 }}>
            💡 <strong>Simulated Sandbox active:</strong> Videos will be scheduled and published immediately into the system log history with interactive previews. No actual network request is sent to public social networks.
          </div>
        )}

        {mode === 'production' && (
          <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.2)', padding: '12px 16px', borderRadius: '10px', fontSize: '0.85rem', color: '#fef3c7', lineHeight: 1.4 }}>
            ⚠️ <strong>Live API Mode active:</strong> Videos scheduled in the queue will be dispatched directly to your live developer channels using the configurations below. Ensure tokens are accurate.
          </div>
        )}

        {/* API Credentials Grid */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* YouTube Section */}
          <div style={{ border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px' }}>
            <h3 style={{ fontSize: '1rem', color: 'var(--accent-indigo)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              🔴 YouTube Data API
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>OAuth Client ID</label>
                <input
                  type="text"
                  placeholder="xxxx-xxxx.apps.googleusercontent.com"
                  className="form-input"
                  value={ytClientId}
                  onChange={(e) => setYtClientId(e.target.value)}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>OAuth Client Secret</label>
                  <input
                    type="password"
                    placeholder="GOCSPX-xxxxxx"
                    className="form-input"
                    value={ytClientSecret}
                    onChange={(e) => setYtClientSecret(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>OAuth Refresh Token</label>
                  <input
                    type="password"
                    placeholder="1//xxxxxx"
                    className="form-input"
                    value={ytRefreshToken}
                    onChange={(e) => setYtRefreshToken(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Reddit Section */}
          <div style={{ border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px' }}>
            <h3 style={{ fontSize: '1rem', color: 'var(--accent-orange)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              🟠 Reddit Script API
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Personal Client ID</label>
                  <input
                    type="text"
                    placeholder="e.g. standard ID characters"
                    className="form-input"
                    value={redditClientId}
                    onChange={(e) => setRedditClientId(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Reddit Client Secret</label>
                  <input
                    type="password"
                    placeholder="e.g. secret key"
                    className="form-input"
                    value={redditClientSecret}
                    onChange={(e) => setRedditClientSecret(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Reddit Username</label>
                  <input
                    type="text"
                    placeholder="u/username"
                    className="form-input"
                    value={redditUsername}
                    onChange={(e) => setRedditUsername(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Reddit Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    className="form-input"
                    value={redditPassword}
                    onChange={(e) => setRedditPassword(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Meta (FB & IG) Section */}
          <div style={{ border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px' }}>
            <h3 style={{ fontSize: '1rem', color: 'var(--accent-purple)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              🔵 Meta (Instagram & Facebook Pages)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Instagram Business Page ID</label>
                  <input
                    type="text"
                    placeholder="e.g. 1784xxxxxxxx"
                    className="form-input"
                    value={metaInstaId}
                    onChange={(e) => setMetaInstaId(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Facebook Page ID</label>
                  <input
                    type="text"
                    placeholder="e.g. 1092xxxxxxxx"
                    className="form-input"
                    value={metaFbId}
                    onChange={(e) => setMetaFbId(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>System Page Access Token</label>
                <input
                  type="password"
                  placeholder="EAABxxxxxxxxxxxxxxxxxxxx"
                  className="form-input"
                  value={metaToken}
                  onChange={(e) => setMetaToken(e.target.value)}
                />
              </div>
            </div>
          </div>

        </div>

        {/* Action Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
          <div>
            {saveSuccess && (
              <span style={{ color: 'var(--accent-green)', fontSize: '0.9rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}>
                ✓ Settings saved and scheduled!
              </span>
            )}
          </div>
          <button type="submit" disabled={isSaving} className="btn-primary" style={{ padding: '10px 20px', fontSize: '0.9rem' }}>
            {isSaving ? 'Saving...' : '💾 Save Settings'}
          </button>
        </div>
      </form>

      {/* Sidebar Setup Guide & Logs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* API Help Cards */}
        <div className="glass-card" style={{ padding: '16px' }}>
          <h3 style={{ fontSize: '0.95rem', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
            📚 Quick Developer Help
          </h3>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
            <li>
              🔐 <strong>OAuth Tokens:</strong> For YouTube, build an OAuth desktop credential in Google Cloud and fetch the refresh token.
            </li>
            <li>
              🤖 <strong>Reddit Script:</strong> Visit <a href="https://www.reddit.com/prefs/apps" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-cyan)' }}>Reddit App Prefs</a>, create a "script" type app, copy the Client ID + Secret.
            </li>
            <li>
              📱 <strong>Meta Graph API:</strong> Set up a Facebook Page, link an Instagram Business Account, and use Meta's Graph API Explorer to generate a long-lived Access Token.
            </li>
          </ul>
        </div>

        {/* Logging Dashboard */}
        <div className="glass-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', height: '360px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
            <h3 style={{ fontSize: '0.95rem' }}>📟 System Activity Log</h3>
            <button
              type="button"
              onClick={onClearLogs}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--accent-red)',
                fontSize: '0.75rem',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              Clear Log
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.75rem', fontFamily: 'monospace' }}>
            {logs.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '40px' }}>
                No active records.
              </div>
            ) : (
              logs.map((log) => {
                let color = 'var(--text-secondary)';
                if (log.type === 'success') color = 'var(--accent-green)';
                if (log.type === 'error') color = 'var(--accent-red)';
                if (log.type === 'warning') color = 'var(--accent-orange)';
                
                return (
                  <div key={log.id} style={{ display: 'flex', flexDirection: 'column', padding: '6px', background: 'rgba(255,255,255,0.01)', borderRadius: '4px', borderLeft: `2px solid ${
                    log.type === 'success' ? 'var(--accent-green)' :
                    log.type === 'error' ? 'var(--accent-red)' :
                    log.type === 'warning' ? 'var(--accent-orange)' : 'var(--accent-indigo)'
                  }` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.7rem', marginBottom: '2px' }}>
                      <span>[{log.platform.toUpperCase()}]</span>
                      <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <div style={{ color }}>{log.message}</div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
