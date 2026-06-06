import React, { useState } from 'react';

interface HistoryItem {
  id: string;
  fileName: string;
  videoUrl: string;
  publishedAt: string;
  mode: 'simulated' | 'production';
  results: {
    postedAt: string;
    platforms: {
      [platformName: string]: {
        success: boolean;
        url: string;
        error?: string;
        details: any;
      };
    };
  };
}

interface HistoryLogProps {
  history: HistoryItem[];
  onClearHistory: () => Promise<void>;
}

export const HistoryLog: React.FC<HistoryLogProps> = ({ history, onClearHistory }) => {
  const [activePreview, setActivePreview] = useState<{
    platform: string;
    item: HistoryItem;
    details: any;
  } | null>(null);

  const [interactiveLike, setInteractiveLike] = useState(false);
  const [interactiveUpvote, setInteractiveUpvote] = useState<number>(0); // -1, 0, 1

  const triggerPreview = (platform: string, item: HistoryItem, details: any) => {
    setInteractiveLike(false);
    setInteractiveUpvote(0);
    setActivePreview({ platform, item, details });
  };

  const closePreview = () => {
    setActivePreview(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Header Info */}
      <div className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            📜 Publication Logs & Mock Previews
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '2px' }}>
            Review completed publications and click on platform chips to view their live layouts.
          </p>
        </div>
        {history.length > 0 && (
          <button type="button" onClick={onClearHistory} className="btn-danger">
            🗑️ Clear History Log
          </button>
        )}
      </div>

      {/* Main Grid Logs */}
      {history.length === 0 ? (
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '320px', color: 'var(--text-secondary)', textAlign: 'center' }}>
          <span style={{ fontSize: '3rem', marginBottom: '16px' }}>🗄️</span>
          <h3>No Records Found</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px', maxWidth: '340px' }}>
            No videos have been posted yet. As soon as the scheduler fires, records will appear here.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
          {history.map((log) => (
            <div
              key={log.id}
              className="glass-card"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderLeft: `4px solid ${log.mode === 'simulated' ? 'var(--accent-cyan)' : 'var(--accent-green)'}`
              }}
            >
              
              {/* Left Column info */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', width: '50%' }}>
                <div style={{ width: '60px', height: '45px', borderRadius: '6px', background: '#000', overflow: 'hidden', border: '1px solid var(--border-color)', flexShrink: 0 }}>
                  <video src={`http://localhost:8080${log.videoUrl}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
                </div>
                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>{log.fileName}</h4>
                  <div style={{ display: 'flex', gap: '12px', marginTop: '2px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    <span>📅 Published: {new Date(log.publishedAt).toLocaleString()}</span>
                    <span>⚖️ Mode: <strong style={{ color: log.mode === 'simulated' ? 'var(--accent-cyan)' : 'var(--accent-green)' }}>{log.mode.toUpperCase()}</strong></span>
                  </div>
                </div>
              </div>

              {/* Right Column: Platform success chips */}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                {Object.entries(log.results.platforms).map(([platName, result]) => {
                  let color = 'var(--text-muted)';
                  let icon = '🔗';
                  if (platName === 'youtube') { color = 'var(--accent-indigo)'; icon = '📺'; }
                  if (platName === 'reddit') { color = 'var(--accent-orange)'; icon = '🤖'; }
                  if (platName === 'instagram') { color = 'var(--accent-purple)'; icon = '📸'; }
                  if (platName === 'facebook') { color = 'var(--accent-cyan)'; icon = '👥'; }

                  return (
                    <button
                      key={platName}
                      type="button"
                      onClick={() => triggerPreview(platName, log, result.details)}
                      style={{
                        background: result.success ? `${color}15` : 'rgba(239, 68, 68, 0.05)',
                        border: '1px solid',
                        borderColor: result.success ? color : 'var(--accent-red)',
                        color: result.success ? '#fff' : 'var(--accent-red)',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        transition: 'all 0.2s ease'
                      }}
                      title={result.success ? 'View Mock Card' : `Error: ${result.error}`}
                    >
                      <span>{icon}</span>
                      <span>{platName.toUpperCase()}</span>
                      <span style={{ fontSize: '0.7rem' }}>{result.success ? '👁️' : '⚠️'}</span>
                    </button>
                  );
                })}
              </div>

            </div>
          ))}
        </div>
      )}

      {/* OVERLAY POPUP MODAL FOR PREMIUM MOCK SOCIAL MEDIA FEED CARDS */}
      {activePreview && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0,0,0,0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '24px'
        }}>
          
          <div style={{ position: 'relative', width: '100%', maxWidth: activePreview.platform === 'reddit' || activePreview.platform === 'facebook' ? '680px' : '400px' }}>
            
            {/* Close Button */}
            <button
              onClick={closePreview}
              style={{
                position: 'absolute',
                top: '-36px',
                right: '0px',
                background: 'transparent',
                border: 'none',
                color: '#fff',
                fontSize: '1.5rem',
                cursor: 'pointer'
              }}
            >
              ✕ Close Preview
            </button>

            {/* INSTAGRAM REELS POPUP MOCK (Sleek smartphone viewport) */}
            {activePreview.platform === 'instagram' && (
              <div style={{
                background: '#000',
                borderRadius: '24px',
                border: '8px solid #222',
                overflow: 'hidden',
                position: 'relative',
                height: '660px',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 10px 40px rgba(139,92,246,0.3)'
              }}>
                {/* Reel Video background container */}
                <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', background: '#000' }}>
                  <video
                    src={`http://localhost:8080${activePreview.item.videoUrl}`}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    controls
                    autoPlay
                    loop
                  />
                  
                  {/* Right hand Reel Actions panel */}
                  <div style={{ position: 'absolute', right: '12px', bottom: '100px', display: 'flex', flexDirection: 'column', gap: '18px', alignItems: 'center', zIndex: 10 }}>
                    
                    {/* Love action */}
                    <div style={{ textAlign: 'center', cursor: 'pointer' }} onClick={() => setInteractiveLike(!interactiveLike)}>
                      <span style={{ fontSize: '1.6rem', color: interactiveLike ? 'var(--accent-red)' : '#fff' }}>{interactiveLike ? '❤️' : '🤍'}</span>
                      <div style={{ fontSize: '0.65rem', fontWeight: 600 }}>{interactiveLike ? '4,521' : '4,520'}</div>
                    </div>

                    {/* Comment action */}
                    <div style={{ textAlign: 'center' }}>
                      <span style={{ fontSize: '1.6rem' }}>💬</span>
                      <div style={{ fontSize: '0.65rem', fontWeight: 600 }}>184</div>
                    </div>

                    {/* Share action */}
                    <div style={{ textAlign: 'center' }}>
                      <span style={{ fontSize: '1.6rem' }}>✈️</span>
                      <div style={{ fontSize: '0.65rem', fontWeight: 600 }}>Share</div>
                    </div>

                    {/* Profile audio disk */}
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      background: 'radial-gradient(circle, #333, #000)',
                      border: '2px solid #fff',
                      animation: 'spin 4s linear infinite',
                      marginTop: '10px'
                    }}>
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifySelf: 'center', fontSize: '0.6rem', justifyContent: 'center' }}>🎵</div>
                    </div>

                  </div>

                  {/* Bottom Reel Caption Info */}
                  <div style={{ position: 'absolute', left: '16px', bottom: '24px', right: '80px', color: '#fff', zIndex: 10, textShadow: '0 2px 4px rgba(0,0,0,0.8)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700 }}>IG</div>
                      <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>instachannel_pro</span>
                      <span style={{ fontSize: '0.7rem', padding: '3px 8px', borderRadius: '4px', border: '1px solid #fff', fontWeight: 600 }}>Follow</span>
                    </div>
                    <p style={{ fontSize: '0.8rem', lineHeight: 1.3, marginBottom: '6px' }}>{activePreview.details.caption || 'Scheduled Video Reel!'}</p>
                    <div style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span>🎵</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Original Audio • instachannel_pro</span>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* YOUTUBE SHORTS POPUP MOCK (Shorts smartphone viewport) */}
            {activePreview.platform === 'youtube' && (
              <div style={{
                background: '#0f0f0f',
                borderRadius: '24px',
                border: '8px solid #222',
                overflow: 'hidden',
                position: 'relative',
                height: '660px',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 10px 40px rgba(99,102,241,0.3)'
              }}>
                <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', background: '#000' }}>
                  <video
                    src={`http://localhost:8080${activePreview.item.videoUrl}`}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    controls
                    autoPlay
                    loop
                  />
                  
                  {/* YouTube Action panel */}
                  <div style={{ position: 'absolute', right: '12px', bottom: '90px', display: 'flex', flexDirection: 'column', gap: '18px', alignItems: 'center', zIndex: 10 }}>
                    
                    {/* Shorts Like */}
                    <div style={{ textAlign: 'center', cursor: 'pointer' }} onClick={() => setInteractiveLike(!interactiveLike)}>
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: 'rgba(30,30,30,0.6)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.2rem'
                      }}>
                        {interactiveLike ? '👍' : '👍'}
                      </div>
                      <div style={{ fontSize: '0.65rem', fontWeight: 600, marginTop: '2px', color: interactiveLike ? 'var(--accent-indigo)' : '#fff' }}>{interactiveLike ? '1.2K' : '1.1K'}</div>
                    </div>

                    {/* Shorts Dislike */}
                    <div style={{ textAlign: 'center' }}>
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: 'rgba(30,30,30,0.6)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.2rem'
                      }}>
                        👎
                      </div>
                      <div style={{ fontSize: '0.65rem', fontWeight: 600, marginTop: '2px' }}>Dislike</div>
                    </div>

                    {/* Shorts Comment */}
                    <div style={{ textAlign: 'center' }}>
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: 'rgba(30,30,30,0.6)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.2rem'
                      }}>
                        💬
                      </div>
                      <div style={{ fontSize: '0.65rem', fontWeight: 600, marginTop: '2px' }}>42</div>
                    </div>

                    {/* Shorts Share */}
                    <div style={{ textAlign: 'center' }}>
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: 'rgba(30,30,30,0.6)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.2rem'
                      }}>
                        ↪️
                      </div>
                      <div style={{ fontSize: '0.65rem', fontWeight: 600, marginTop: '2px' }}>Share</div>
                    </div>

                  </div>

                  {/* YouTube Bottom Banner */}
                  <div style={{ position: 'absolute', left: '16px', bottom: '24px', right: '80px', color: '#fff', zIndex: 10, textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#ff0000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700 }}>YT</div>
                      <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>@creator_studio</span>
                      <button style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: '20px', background: '#fff', border: 'none', color: '#000', fontWeight: 700, cursor: 'pointer' }}>Subscribe</button>
                    </div>
                    <h3 style={{ fontSize: '0.9rem', fontWeight: 500, lineHeight: 1.3, marginBottom: '6px' }}>{activePreview.details.title || 'Scheduled Video'}</h3>
                    <p style={{ fontSize: '0.75rem', color: '#ccc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{activePreview.details.description || ''}</p>
                  </div>

                </div>
              </div>
            )}

            {/* FACEBOOK FEED MOCK (Horizontal / standard post layout) */}
            {activePreview.platform === 'facebook' && (
              <div style={{
                background: '#18191a',
                borderRadius: '16px',
                border: '1px solid #3e4042',
                overflow: 'hidden',
                boxShadow: '0 10px 40px rgba(6,182,212,0.3)',
                display: 'flex',
                flexDirection: 'column',
                color: '#e4e6eb'
              }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifySelf: 'space-between', padding: '12px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#1877f2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.9rem', fontWeight: 700 }}>FB</div>
                    <div>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#e4e6eb' }}>Media Page</h4>
                      <span style={{ fontSize: '0.75rem', color: '#b0b3b8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        Just now • 🌐
                      </span>
                    </div>
                  </div>
                  <span style={{ fontSize: '1.2rem', cursor: 'pointer', color: '#b0b3b8' }}>•••</span>
                </div>

                {/* Caption */}
                <p style={{ padding: '0 16px 12px 16px', fontSize: '0.85rem', lineHeight: 1.4 }}>
                  {activePreview.details.caption || 'Scheduled Video Post!'}
                </p>

                {/* Media Container */}
                <div style={{ width: '100%', background: '#000', height: '360px', display: 'flex', alignItems: 'center' }}>
                  <video
                    src={`http://localhost:8080${activePreview.item.videoUrl}`}
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    controls
                    autoPlay
                  />
                </div>

                {/* Info Bar */}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 16px', fontSize: '0.8rem', color: '#b0b3b8', borderBottom: '1px solid #3e4042' }}>
                  <span>👍 ❤️ 24 likes</span>
                  <span>1 comment • 3 shares</span>
                </div>

                {/* Bottom Actions */}
                <div style={{ display: 'flex', justifySelf: 'stretch', padding: '4px 16px', borderBottom: '1px solid #3e4042' }}>
                  <button
                    onClick={() => setInteractiveLike(!interactiveLike)}
                    style={{
                      flex: 1,
                      padding: '8px',
                      background: 'transparent',
                      border: 'none',
                      color: interactiveLike ? '#1877f2' : '#b0b3b8',
                      fontWeight: 600,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px'
                    }}
                  >
                    <span>{interactiveLike ? '👍 Liked' : '👍 Like'}</span>
                  </button>
                  <button style={{ flex: 1, padding: '8px', background: 'transparent', border: 'none', color: '#b0b3b8', fontWeight: 600, fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                    <span>💬 Comment</span>
                  </button>
                  <button style={{ flex: 1, padding: '8px', background: 'transparent', border: 'none', color: '#b0b3b8', fontWeight: 600, fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                    <span>✈️ Share</span>
                  </button>
                </div>

              </div>
            )}

            {/* REDDIT POST MOCK (Clean, modern forum layout) */}
            {activePreview.platform === 'reddit' && (
              <div style={{
                background: '#1A1A1B',
                borderRadius: '12px',
                border: '1px solid #343536',
                overflow: 'hidden',
                boxShadow: '0 10px 40px rgba(245,158,11,0.3)',
                display: 'flex',
                color: '#D7DADC'
              }}>
                {/* Left Side: Upvotes */}
                <div style={{
                  width: '44px',
                  background: '#151516',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  paddingTop: '12px',
                  gap: '6px'
                }}>
                  <button
                    onClick={() => setInteractiveUpvote(interactiveUpvote === 1 ? 0 : 1)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: interactiveUpvote === 1 ? 'var(--accent-orange)' : '#878A8C',
                      fontSize: '1.2rem',
                      cursor: 'pointer'
                    }}
                  >
                    ▲
                  </button>
                  <span style={{
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: interactiveUpvote === 1 ? 'var(--accent-orange)' : (interactiveUpvote === -1 ? 'var(--accent-indigo)' : '#D7DADC')
                  }}>
                    {124 + interactiveUpvote}
                  </span>
                  <button
                    onClick={() => setInteractiveUpvote(interactiveUpvote === -1 ? 0 : -1)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: interactiveUpvote === -1 ? 'var(--accent-indigo)' : '#878A8C',
                      fontSize: '1.2rem',
                      cursor: 'pointer'
                    }}
                  >
                    ▼
                  </button>
                </div>

                {/* Right Side: Reddit Thread Details */}
                <div style={{ flex: 1, padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  
                  {/* Metadata */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: '#818384' }}>
                    <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: '#ff4500', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', fontWeight: 700, color: '#fff' }}>r</div>
                    <span style={{ fontWeight: 700, color: '#D7DADC' }}>r/{activePreview.details.subreddit || 'videos'}</span>
                    <span>• Posted by u/scheduler_bot Just Now</span>
                  </div>

                  {/* Title */}
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 500 }}>
                    {activePreview.details.nsfw && <span style={{ color: '#ff585b', border: '1px solid #ff585b', borderRadius: '4px', fontSize: '0.65rem', padding: '2px 4px', marginRight: '6px', fontWeight: 700 }}>NSFW</span>}
                    {activePreview.details.spoiler && <span style={{ color: '#fff', border: '1px solid #7f7f7f', background: '#3f3f3f', borderRadius: '4px', fontSize: '0.65rem', padding: '2px 4px', marginRight: '6px', fontWeight: 700 }}>SPOILER</span>}
                    {activePreview.details.title || 'Scheduled Video Submission'}
                  </h3>

                  {/* Media Container */}
                  <div style={{ width: '100%', background: '#000', height: '360px', display: 'flex', alignItems: 'center', borderRadius: '6px', overflow: 'hidden' }}>
                    <video
                      src={`http://localhost:8080${activePreview.item.videoUrl}`}
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      controls
                      autoPlay
                    />
                  </div>

                  {/* Bottom Footer Actions */}
                  <div style={{ display: 'flex', gap: '14px', borderTop: '1px solid #343536', paddingTop: '10px', fontSize: '0.8rem', color: '#818384' }}>
                    <span style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      💬 <strong>12 Comments</strong>
                    </span>
                    <span style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      🔗 <strong>Share</strong>
                    </span>
                    <span style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      💾 <strong>Save</strong>
                    </span>
                  </div>

                </div>

              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
};
