import React, { useState, useEffect } from 'react';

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

interface Settings {
  intervalMinutes: number;
  isEnabled: boolean;
  mode: 'simulated' | 'production';
  nextPostTime: string | null;
}

interface ActiveQueueProps {
  queue: QueueItem[];
  settings: Settings;
  onToggleScheduler: (enabled: boolean) => Promise<void>;
  onRemoveItem: (id: string) => Promise<void>;
  onReorderQueue: (newOrderIds: string[]) => Promise<void>;
  onPostNow: (id: string) => Promise<void>;
  onIntervalChange: (minutes: number) => Promise<void>;
}

export const ActiveQueue: React.FC<ActiveQueueProps> = ({
  queue,
  settings,
  onToggleScheduler,
  onRemoveItem,
  onReorderQueue,
  onPostNow,
  onIntervalChange
}) => {
  const [timeLeft, setTimeLeft] = useState<string>('00:00:00');
  const [quickInterval, setQuickInterval] = useState<number>(settings.intervalMinutes);
  const [isUpdatingInterval, setIsUpdatingInterval] = useState(false);

  // Synchronize local input state with server settings
  useEffect(() => {
    setQuickInterval(settings.intervalMinutes);
  }, [settings.intervalMinutes]);

  // Real-time ticking countdown logic
  useEffect(() => {
    if (!settings.isEnabled || !settings.nextPostTime || queue.length === 0) {
      setTimeLeft('--:--:--');
      return;
    }

    const intervalId = setInterval(() => {
      const now = Date.now();
      const target = new Date(settings.nextPostTime!).getTime();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft('00:00:00');
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      const pad = (n: number) => String(n).padStart(2, '0');
      setTimeLeft(`${pad(hours)}:${pad(minutes)}:${pad(seconds)}`);
    }, 1000);

    return () => clearInterval(intervalId);
  }, [settings.isEnabled, settings.nextPostTime, queue]);

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const newQueue = [...queue];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= queue.length) return;

    // Swap items
    const temp = newQueue[index];
    newQueue[index] = newQueue[targetIndex];
    newQueue[targetIndex] = temp;

    const ids = newQueue.map(item => item.id);
    await onReorderQueue(ids);
  };

  const handleIntervalSave = async () => {
    setIsUpdatingInterval(true);
    await onIntervalChange(quickInterval);
    setIsUpdatingInterval(false);
  };

  // Helper to calculate sequential scheduled timestamps for secondary queue items
  const getScheduledTime = (index: number) => {
    if (!settings.nextPostTime) return 'Not Scheduled';
    
    const baseTime = new Date(settings.nextPostTime).getTime();
    const intervalMs = settings.intervalMinutes * 60 * 1000;
    const itemTime = baseTime + (index * intervalMs);
    
    return new Date(itemTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px', alignItems: 'start' }}>
      
      {/* Left Column: Active Queue Card List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        
        {/* Header toolbar */}
        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              📋 Active Dispatch Queue
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '2px' }}>
              Arrange the scheduled release sequence for your social reels and videos.
            </p>
          </div>
          <span style={{ fontSize: '0.85rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', padding: '6px 12px', borderRadius: '20px', fontWeight: 500 }}>
            ⚡ Queue Length: <strong>{queue.length}</strong>
          </span>
        </div>

        {/* Video List */}
        {queue.length === 0 ? (
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '320px', color: 'var(--text-secondary)', textAlign: 'center' }}>
            <span style={{ fontSize: '3rem', marginBottom: '16px' }}>📭</span>
            <h3>No Videos Scheduled</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px', maxWidth: '340px' }}>
              Your social pipeline is empty. Head to the <strong>Upload Hub</strong> to stage and configure new uploads.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {queue.map((item, index) => (
              <div
                key={item.id}
                className="glass-card"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '16px',
                  borderLeft: index === 0 && settings.isEnabled ? '4px solid var(--accent-purple)' : '1px solid var(--border-color)',
                  background: index === 0 && settings.isEnabled ? 'rgba(139, 92, 246, 0.02)' : 'var(--bg-card)'
                }}
              >
                {/* Thumb and Details */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', width: '55%' }}>
                  
                  {/* Position Badge */}
                  <span style={{
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    color: index === 0 ? 'var(--accent-purple)' : 'var(--text-muted)',
                    background: 'rgba(255,255,255,0.02)',
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1px solid var(--border-color)'
                  }}>
                    {index + 1}
                  </span>

                  <div style={{ width: '80px', height: '60px', borderRadius: '8px', background: '#000', overflow: 'hidden', border: '1px solid var(--border-color)', flexShrink: 0 }}>
                    <video src={`http://localhost:8080${item.videoUrl}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
                  </div>

                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>{item.fileName}</h3>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        🕒 Post Time: <strong style={{ color: index === 0 && settings.isEnabled ? 'var(--accent-purple)' : 'var(--accent-cyan)' }}>{getScheduledTime(index)}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Platforms List */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', width: '20%', justifyContent: 'center' }}>
                  {item.platforms.map((plat) => {
                    let color = 'var(--text-muted)';
                    let icon = '🔗';
                    if (plat.name === 'youtube') { color = 'var(--accent-indigo)'; icon = '📺'; }
                    if (plat.name === 'reddit') { color = 'var(--accent-orange)'; icon = '🤖'; }
                    if (plat.name === 'instagram') { color = 'var(--accent-purple)'; icon = '📸'; }
                    if (plat.name === 'facebook') { color = 'var(--accent-cyan)'; icon = '👥'; }

                    return (
                      <span
                        key={plat.name}
                        title={plat.title || plat.caption || `Subreddit: r/${plat.subreddit}`}
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          padding: '4px 8px',
                          borderRadius: '12px',
                          border: '1px solid',
                          borderColor: color,
                          background: `${color}15`,
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px'
                        }}
                      >
                        <span>{icon}</span>
                        <span>{plat.name.toUpperCase()}</span>
                      </span>
                    );
                  })}
                </div>

                {/* Controls Action Panel */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  
                  {/* Up/Down Arrow Sorters */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMove(index, 'up')}
                      style={{
                        background: 'rgba(255,255,255,0.02)',
                        border: '1px solid var(--border-color)',
                        color: index === 0 ? 'var(--text-muted)' : 'var(--text-primary)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        cursor: index === 0 ? 'not-allowed' : 'pointer',
                        fontSize: '0.7rem'
                      }}
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      disabled={index === queue.length - 1}
                      onClick={() => handleMove(index, 'down')}
                      style={{
                        background: 'rgba(255,255,255,0.02)',
                        border: '1px solid var(--border-color)',
                        color: index === queue.length - 1 ? 'var(--text-muted)' : 'var(--text-primary)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        cursor: index === queue.length - 1 ? 'not-allowed' : 'pointer',
                        fontSize: '0.7rem'
                      }}
                    >
                      ▼
                    </button>
                  </div>

                  {/* Immediate Post Override */}
                  <button
                    type="button"
                    title="Publish Immediately (Ignores remaining delay)"
                    onClick={() => onPostNow(item.id)}
                    style={{
                      background: 'rgba(6, 182, 212, 0.08)',
                      color: 'var(--accent-cyan)',
                      border: '1px solid rgba(6, 182, 212, 0.2)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    ⚡ Now
                  </button>

                  {/* Remove Button */}
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    style={{
                      background: 'rgba(239, 68, 68, 0.08)',
                      color: 'var(--accent-red)',
                      border: '1px solid rgba(239, 68, 68, 0.2)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    🗑️ Remove
                  </button>

                </div>

              </div>
            ))}
          </div>
        )}

      </div>

      {/* Right Column: Clock & Operational Controls */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Countdown card */}
        <div className="glass-card glow-purple" style={{ textAlign: 'center', padding: '30px 20px' }}>
          <h3 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>
            Next Broadcast Countdown
          </h3>
          <div style={{ fontSize: '2.5rem', fontWeight: 800, fontFamily: 'monospace', color: settings.isEnabled && queue.length > 0 ? 'var(--accent-purple)' : 'var(--text-muted)', textShadow: settings.isEnabled && queue.length > 0 ? '0 0 10px var(--accent-purple-glow)' : 'none', margin: '12px 0' }}>
            {timeLeft}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', fontSize: '0.85rem', marginBottom: '20px' }}>
            <span className={`pulse-indicator ${settings.isEnabled ? (queue.length > 0 ? 'green' : 'orange') : 'red'}`} />
            <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
              Status: {settings.isEnabled ? (queue.length > 0 ? 'Scheduling Active' : 'Waiting for Uploads') : 'Scheduler Paused'}
            </span>
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{
              width: '100%',
              padding: '12px',
              fontSize: '0.95rem',
              background: settings.isEnabled ? 'rgba(239, 68, 68, 0.1)' : 'linear-gradient(135deg, var(--accent-purple), var(--accent-indigo))',
              color: settings.isEnabled ? 'var(--accent-red)' : '#fff',
              border: settings.isEnabled ? '1px solid rgba(239, 68, 68, 0.2)' : 'none',
              boxShadow: settings.isEnabled ? 'none' : '0 4px 12px var(--accent-purple-glow)'
            }}
            onClick={() => onToggleScheduler(!settings.isEnabled)}
          >
            {settings.isEnabled ? '⏸ Pause Scheduler Engine' : '▶ Start Scheduler Engine'}
          </button>
        </div>

        {/* Quick Config card */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '0.95rem', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
            ⚙️ Quick Frequency Settings
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Interval Duration</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="number"
                  min="1"
                  className="form-input"
                  value={quickInterval}
                  onChange={(e) => setQuickInterval(Number(e.target.value))}
                />
                <button
                  type="button"
                  onClick={handleIntervalSave}
                  disabled={isUpdatingInterval}
                  className="btn-secondary"
                  style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                >
                  Apply
                </button>
              </div>
            </div>
            
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
              💡 Changing the interval will automatically reset and recalculate the countdown timer for the next staged video in queue.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
};
