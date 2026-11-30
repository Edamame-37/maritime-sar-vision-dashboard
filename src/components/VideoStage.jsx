export function VideoStage({
  videoRef,
  sourceType,
  sourceLabel,
  annotatedUrl,
  onEnded,
  onPlayingChange,
}) {
  return (
    <section className="video-workspace" aria-label="Video workspace">
      <div className="stage-header">
        <div>
          <p className="section-kicker">LIVE ANALYSIS</p>
          <h2>{sourceLabel}</h2>
        </div>
        <span className="privacy-label">Frames stay on this computer</span>
      </div>
      <div className="stage-grid">
        <figure className="feed-card">
          <figcaption>Original source</figcaption>
          <div className="media-frame">
            <video
              ref={videoRef}
              muted
              playsInline
              onEnded={onEnded}
              onPlay={() => onPlayingChange(true)}
              onPause={() => onPlayingChange(false)}
            />
            {sourceType === 'none' && (
              <div className="empty-state">
                <span className="radar-mark" />
                <strong>No active source</strong>
                <p>Start a camera or import a local video.</p>
              </div>
            )}
          </div>
        </figure>
        <figure className="feed-card feed-card--processed">
          <figcaption>YOLO candidate overlay</figcaption>
          <div className="media-frame">
            {annotatedUrl ? (
              <img src={annotatedUrl} alt="Latest annotated inference frame" />
            ) : (
              <div className="empty-state">
                <span className="scan-line" />
                <strong>Awaiting inference</strong>
                <p>The first processed frame appears after the model is ready.</p>
              </div>
            )}
          </div>
        </figure>
      </div>
    </section>
  )
}
