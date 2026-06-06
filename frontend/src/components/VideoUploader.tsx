import React, { useState, useRef } from 'react';

interface StagedVideo {
  id: string;
  file: File;
  previewUrl: string;
  platforms: {
    youtube?: {
      enabled: boolean;
      title: string;
      description: string;
      privacy: 'public' | 'private' | 'unlisted';
      tags: string;
    };
    reddit?: {
      enabled: boolean;
      subreddit: string;
      title: string;
      nsfw: boolean;
      spoiler: boolean;
    };
    instagram?: {
      enabled: boolean;
      caption: string;
    };
    facebook?: {
      enabled: boolean;
      title: string;
      caption: string;
    };
  };
}

interface VideoUploaderProps {
  onUploadSuccess: () => void;
}

export const VideoUploader: React.FC<VideoUploaderProps> = ({ onUploadSuccess }) => {
  const [stagedFiles, setStagedFiles] = useState<StagedVideo[]>([]);
  const [activeStagedId, setActiveStagedId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      addFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(Array.from(e.target.files));
    }
  };

  const addFiles = (files: File[]) => {
    const videoFiles = files.filter(f => f.type.startsWith('video/'));
    if (videoFiles.length === 0) {
      alert('Please upload valid video files only.');
      return;
    }

    const newStaged: StagedVideo[] = videoFiles.map(file => {
      const id = Date.now() + '-' + Math.round(Math.random() * 1e5);
      return {
        id,
        file,
        previewUrl: URL.createObjectURL(file),
        platforms: {
          youtube: {
            enabled: true,
            title: file.name.replace(/\.[^/.]+$/, ""),
            description: 'Check out my scheduled video!',
            privacy: 'private',
            tags: 'vlog, shorts, schedule'
          },
          reddit: {
            enabled: false,
            subreddit: 'videos',
            title: file.name.replace(/\.[^/.]+$/, ""),
            nsfw: false,
            spoiler: false
          },
          instagram: {
            enabled: false,
            caption: 'New reel dropping! #fyp #viral #shorts'
          },
          facebook: {
            enabled: false,
            title: file.name.replace(/\.[^/.]+$/, ""),
            caption: 'Check out this clip!'
          }
        }
      };
    });

    setStagedFiles(prev => [...prev, ...newStaged]);
    if (!activeStagedId && newStaged.length > 0) {
      setActiveStagedId(newStaged[0].id);
    }
  };

  const removeStaged = (id: string) => {
    setStagedFiles(prev => prev.filter(f => f.id !== id));
    if (activeStagedId === id) {
      const remaining = stagedFiles.filter(f => f.id !== id);
      setActiveStagedId(remaining.length > 0 ? remaining[0].id : null);
    }
  };

  const updateMetadata = (
    id: string,
    platform: 'youtube' | 'reddit' | 'instagram' | 'facebook',
    field: string,
    value: any
  ) => {
    setStagedFiles(prev =>
      prev.map(item => {
        if (item.id !== id) return item;
        return {
          ...item,
          platforms: {
            ...item.platforms,
            [platform]: {
              ...item.platforms[platform],
              [field]: value
            }
          }
        };
      })
    );
  };

  const togglePlatform = (id: string, platform: 'youtube' | 'reddit' | 'instagram' | 'facebook') => {
    setStagedFiles(prev =>
      prev.map(item => {
        if (item.id !== id) return item;
        const currentPlat = item.platforms[platform];
        if (!currentPlat) return item;
        return {
          ...item,
          platforms: {
            ...item.platforms,
            [platform]: {
              ...currentPlat,
              enabled: !currentPlat.enabled
            }
          }
        };
      })
    );
  };

  const handleUploadAll = async () => {
    if (stagedFiles.length === 0) return;
    setIsUploading(true);

    try {
      for (const staged of stagedFiles) {
        // Collect active configurations
        const activePlatforms: any[] = [];
        if (staged.platforms.youtube?.enabled) {
          activePlatforms.push({ name: 'youtube', ...staged.platforms.youtube });
        }
        if (staged.platforms.reddit?.enabled) {
          activePlatforms.push({ name: 'reddit', ...staged.platforms.reddit });
        }
        if (staged.platforms.instagram?.enabled) {
          activePlatforms.push({ name: 'instagram', ...staged.platforms.instagram });
        }
        if (staged.platforms.facebook?.enabled) {
          activePlatforms.push({ name: 'facebook', ...staged.platforms.facebook });
        }

        if (activePlatforms.length === 0) {
          alert(`Please select at least one social media platform for video "${staged.file.name}"`);
          setIsUploading(false);
          return;
        }

        const formData = new FormData();
        formData.append('video', staged.file);
        formData.append('platforms', JSON.stringify(activePlatforms));

        // Perform custom upload with standard XHR to show upload progress bar
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('POST', 'http://localhost:8888/api/upload'); // Fallback or standard proxy
          // Wait, server runs on 8080. Let's make sure it is 8080!
          xhr.open('POST', 'http://localhost:8080/api/upload');

          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
              const percentage = Math.round((event.loaded / event.total) * 100);
              setUploadProgress(prev => ({ ...prev, [staged.id]: percentage }));
            }
          };

          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve();
            } else {
              const res = JSON.parse(xhr.responseText || '{}');
              reject(new Error(res.error || 'Server error uploading file.'));
            }
          };

          xhr.onerror = () => reject(new Error('Network error uploading file.'));
          xhr.send(formData);
        });
      }

      setStagedFiles([]);
      setActiveStagedId(null);
      setUploadProgress({});
      alert('All videos uploaded and staged successfully in background queue!');
      onUploadSuccess();
    } catch (err: any) {
      console.error(err);
      alert(`Upload failed: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const activeVideo = stagedFiles.find(f => f.id === activeStagedId);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '24px', alignItems: 'start' }}>
      
      {/* Left Column: Drag/Drop and Staging Queue */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        
        {/* Upload drop zone */}
        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="glass-card glow-purple"
          style={{
            border: '2px dashed var(--accent-purple)',
            borderRadius: '16px',
            padding: '30px 20px',
            textAlign: 'center',
            cursor: 'pointer',
            background: 'rgba(139, 92, 246, 0.02)',
            transition: 'all 0.2s ease',
          }}
        >
          <input
            type="file"
            ref={fileInputRef}
            multiple
            accept="video/*"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />
          <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📤</div>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '4px' }}>Drag & Drop Videos</h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            or click to browse local files (MP4, MOV, etc.)
          </p>
        </div>

        {/* Staged videos list */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px', minHeight: '260px' }}>
          <h3 style={{ fontSize: '0.95rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', color: 'var(--text-primary)' }}>
            Stage Queue ({stagedFiles.length})
          </h3>
          
          {stagedFiles.length === 0 ? (
            <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', padding: '40px 10px' }}>
              No videos staged. Drag files above to configure metadata and schedule.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto' }}>
              {stagedFiles.map((v) => (
                <div
                  key={v.id}
                  onClick={() => setActiveStagedId(v.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px',
                    borderRadius: '8px',
                    border: '1px solid',
                    borderColor: activeStagedId === v.id ? 'var(--accent-purple)' : 'var(--border-color)',
                    background: activeStagedId === v.id ? 'rgba(139, 92, 246, 0.05)' : 'rgba(255,255,255,0.01)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '80%' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '4px', background: '#000', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <video src={v.previewUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
                    </div>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '70%' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-primary)' }}>{v.file.name}</span>
                      <div style={{ display: 'flex', gap: '4px', marginTop: '2px' }}>
                        {v.platforms.youtube?.enabled && <span style={{ fontSize: '0.7rem', color: 'var(--accent-indigo)' }}>YT</span>}
                        {v.platforms.reddit?.enabled && <span style={{ fontSize: '0.7rem', color: 'var(--accent-orange)' }}>RD</span>}
                        {v.platforms.instagram?.enabled && <span style={{ fontSize: '0.7rem', color: 'var(--accent-purple)' }}>IG</span>}
                        {v.platforms.facebook?.enabled && <span style={{ fontSize: '0.7rem', color: 'var(--accent-cyan)' }}>FB</span>}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removeStaged(v.id); }}
                    style={{ background: 'transparent', border: 'none', color: 'var(--accent-red)', cursor: 'pointer', padding: '4px' }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {stagedFiles.length > 0 && (
            <button
              type="button"
              onClick={handleUploadAll}
              disabled={isUploading}
              className="btn-primary glow-purple"
              style={{ width: '100%', padding: '10px', fontSize: '0.9rem', marginTop: 'auto' }}
            >
              {isUploading ? 'Uploading & Scheduling...' : '⚡ Upload & Schedule Staged'}
            </button>
          )}
        </div>

      </div>

      {/* Right Column: Platform Metadata Config Form */}
      <div className="glass-card" style={{ minHeight: '450px' }}>
        {!activeVideo ? (
          <div style={{ display: 'flex', height: '400px', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', textAlign: 'center' }}>
            <span style={{ fontSize: '3rem', marginBottom: '16px' }}>🎥</span>
            <h3>No Video Selected</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px', maxWidth: '300px' }}>
              Drag and drop some videos on the left to configure descriptions, tags, and settings.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* Header info */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
              <div style={{ width: '80px', height: '60px', borderRadius: '8px', background: '#000', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                <video src={activeVideo.previewUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} controls muted />
              </div>
              <div>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>{activeVideo.file.name}</h2>
                <div style={{ display: 'flex', gap: '12px', marginTop: '4px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <span>⚖️ {(activeVideo.file.size / (1024 * 1024)).toFixed(2)} MB</span>
                  <span>📼 {activeVideo.file.type}</span>
                </div>
              </div>
            </div>

            {/* Custom platform tabs */}
            <div>
              <h3 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
                Select Channels to Publish:
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
                
                {/* YouTube Tab Button */}
                <button
                  type="button"
                  onClick={() => togglePlatform(activeVideo.id, 'youtube')}
                  style={{
                    padding: '12px 8px',
                    borderRadius: '10px',
                    border: '1px solid',
                    borderColor: activeVideo.platforms.youtube?.enabled ? 'var(--accent-indigo)' : 'var(--border-color)',
                    background: activeVideo.platforms.youtube?.enabled ? 'rgba(99, 102, 241, 0.08)' : 'rgba(255,255,255,0.01)',
                    color: activeVideo.platforms.youtube?.enabled ? 'var(--text-primary)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '0.8rem',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <span style={{ fontSize: '1.2rem' }}>📺</span>
                  <span>YouTube</span>
                </button>

                {/* Reddit Tab Button */}
                <button
                  type="button"
                  onClick={() => togglePlatform(activeVideo.id, 'reddit')}
                  style={{
                    padding: '12px 8px',
                    borderRadius: '10px',
                    border: '1px solid',
                    borderColor: activeVideo.platforms.reddit?.enabled ? 'var(--accent-orange)' : 'var(--border-color)',
                    background: activeVideo.platforms.reddit?.enabled ? 'rgba(245, 158, 11, 0.08)' : 'rgba(255,255,255,0.01)',
                    color: activeVideo.platforms.reddit?.enabled ? 'var(--text-primary)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '0.8rem',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <span style={{ fontSize: '1.2rem' }}>🤖</span>
                  <span>Reddit</span>
                </button>

                {/* Instagram Tab Button */}
                <button
                  type="button"
                  onClick={() => togglePlatform(activeVideo.id, 'instagram')}
                  style={{
                    padding: '12px 8px',
                    borderRadius: '10px',
                    border: '1px solid',
                    borderColor: activeVideo.platforms.instagram?.enabled ? 'var(--accent-purple)' : 'var(--border-color)',
                    background: activeVideo.platforms.instagram?.enabled ? 'rgba(139, 92, 246, 0.08)' : 'rgba(255,255,255,0.01)',
                    color: activeVideo.platforms.instagram?.enabled ? 'var(--text-primary)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '0.8rem',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <span style={{ fontSize: '1.2rem' }}>📸</span>
                  <span>Instagram</span>
                </button>

                {/* Facebook Tab Button */}
                <button
                  type="button"
                  onClick={() => togglePlatform(activeVideo.id, 'facebook')}
                  style={{
                    padding: '12px 8px',
                    borderRadius: '10px',
                    border: '1px solid',
                    borderColor: activeVideo.platforms.facebook?.enabled ? 'var(--accent-cyan)' : 'var(--border-color)',
                    background: activeVideo.platforms.facebook?.enabled ? 'rgba(6, 182, 212, 0.08)' : 'rgba(255,255,255,0.01)',
                    color: activeVideo.platforms.facebook?.enabled ? 'var(--text-primary)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '0.8rem',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <span style={{ fontSize: '1.2rem' }}>👥</span>
                  <span>Facebook</span>
                </button>

              </div>
            </div>

            {/* Platform forms container */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
              
              {/* YouTube Config Form */}
              {activeVideo.platforms.youtube?.enabled && (
                <div style={{ border: '1px solid rgba(99, 102, 241, 0.15)', background: 'rgba(99, 102, 241, 0.01)', borderRadius: '12px', padding: '16px' }}>
                  <h3 style={{ fontSize: '0.95rem', color: 'var(--accent-indigo)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    📺 YouTube Video Details
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Video Title</label>
                      <input
                        type="text"
                        className="form-input"
                        value={activeVideo.platforms.youtube.title}
                        onChange={(e) => updateMetadata(activeVideo.id, 'youtube', 'title', e.target.value)}
                      />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Tags (Comma separated)</label>
                        <input
                          type="text"
                          className="form-input"
                          value={activeVideo.platforms.youtube.tags}
                          placeholder="vlog, gaming, tutorial"
                          onChange={(e) => updateMetadata(activeVideo.id, 'youtube', 'tags', e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Privacy Status</label>
                        <select
                          className="form-select"
                          value={activeVideo.platforms.youtube.privacy}
                          onChange={(e) => updateMetadata(activeVideo.id, 'youtube', 'privacy', e.target.value)}
                        >
                          <option value="private">Private</option>
                          <option value="public">Public</option>
                          <option value="unlisted">Unlisted</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Description</label>
                      <textarea
                        rows={3}
                        className="form-textarea"
                        value={activeVideo.platforms.youtube.description}
                        onChange={(e) => updateMetadata(activeVideo.id, 'youtube', 'description', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Reddit Config Form */}
              {activeVideo.platforms.reddit?.enabled && (
                <div style={{ border: '1px solid rgba(245, 158, 11, 0.15)', background: 'rgba(245, 158, 11, 0.01)', borderRadius: '12px', padding: '16px' }}>
                  <h3 style={{ fontSize: '0.95rem', color: 'var(--accent-orange)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    🤖 Reddit Submission Details
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Target Subreddit</label>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <span style={{ color: 'var(--text-muted)', marginRight: '4px', fontSize: '0.9rem' }}>r/</span>
                          <input
                            type="text"
                            className="form-input"
                            value={activeVideo.platforms.reddit.subreddit}
                            onChange={(e) => updateMetadata(activeVideo.id, 'reddit', 'subreddit', e.target.value)}
                          />
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', height: '100%', paddingTop: '20px' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={activeVideo.platforms.reddit.nsfw}
                            onChange={(e) => updateMetadata(activeVideo.id, 'reddit', 'nsfw', e.target.checked)}
                          />
                          🌶️ NSFW
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={activeVideo.platforms.reddit.spoiler}
                            onChange={(e) => updateMetadata(activeVideo.id, 'reddit', 'spoiler', e.target.checked)}
                          />
                          ⚠️ Spoiler
                        </label>
                      </div>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Submission Title</label>
                      <input
                        type="text"
                        className="form-input"
                        value={activeVideo.platforms.reddit.title}
                        onChange={(e) => updateMetadata(activeVideo.id, 'reddit', 'title', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Instagram Config Form */}
              {activeVideo.platforms.instagram?.enabled && (
                <div style={{ border: '1px solid rgba(139, 92, 246, 0.15)', background: 'rgba(139, 92, 246, 0.01)', borderRadius: '12px', padding: '16px' }}>
                  <h3 style={{ fontSize: '0.95rem', color: 'var(--accent-purple)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    📸 Instagram Reels Caption
                  </h3>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Reels Description</label>
                    <textarea
                      rows={3}
                      className="form-textarea"
                      placeholder="Write hashtags like #viral, #reels..."
                      value={activeVideo.platforms.instagram.caption}
                      onChange={(e) => updateMetadata(activeVideo.id, 'instagram', 'caption', e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* Facebook Config Form */}
              {activeVideo.platforms.facebook?.enabled && (
                <div style={{ border: '1px solid rgba(6, 182, 212, 0.15)', background: 'rgba(6, 182, 212, 0.01)', borderRadius: '12px', padding: '16px' }}>
                  <h3 style={{ fontSize: '0.95rem', color: 'var(--accent-cyan)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    👥 Facebook Feed Video Details
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Video Feed Title</label>
                      <input
                        type="text"
                        className="form-input"
                        value={activeVideo.platforms.facebook.title}
                        onChange={(e) => updateMetadata(activeVideo.id, 'facebook', 'title', e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Feed Description</label>
                      <textarea
                        rows={3}
                        className="form-textarea"
                        value={activeVideo.platforms.facebook.caption}
                        onChange={(e) => updateMetadata(activeVideo.id, 'facebook', 'caption', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* If no platforms are selected */}
              {!activeVideo.platforms.youtube?.enabled &&
               !activeVideo.platforms.reddit?.enabled &&
               !activeVideo.platforms.instagram?.enabled &&
               !activeVideo.platforms.facebook?.enabled && (
                <div style={{ border: '1px dashed var(--accent-red)', background: 'rgba(239, 68, 68, 0.02)', padding: '24px', borderRadius: '12px', textAlign: 'center', color: 'var(--accent-red)' }}>
                  ⚠️ You must enable at least one social media channel to schedule this video!
                </div>
              )}

            </div>

            {/* Individual upload progress bar if uploading */}
            {isUploading && uploadProgress[activeVideo.id] !== undefined && (
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px' }}>
                  <span>Uploading video payload...</span>
                  <span style={{ fontWeight: 600, color: 'var(--accent-purple)' }}>{uploadProgress[activeVideo.id]}%</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${uploadProgress[activeVideo.id]}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent-purple), var(--accent-indigo))', transition: 'width 0.1s ease' }} />
                </div>
              </div>
            )}

          </div>
        )}
      </div>

    </div>
  );
};
