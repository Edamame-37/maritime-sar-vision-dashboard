export function Header({ backendStatus, modelName }) {
  const healthy = backendStatus === 'PASS'
  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">MARITIME SEARCH &amp; RESCUE VISION</p>
        <h1>Candidate Detection Console</h1>
      </div>
      <div className="model-badge" aria-label={`Backend status ${backendStatus}`}>
        <span className={`status-dot ${healthy ? 'status-dot--online' : ''}`} />
        <span>
          <strong>{modelName}</strong>
          <small>{healthy ? 'Frozen model ready' : 'Backend unavailable'}</small>
        </span>
      </div>
    </header>
  )
}
