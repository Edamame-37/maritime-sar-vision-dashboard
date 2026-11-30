export function StatusPanel({ socketStatus, sourceError, socketError }) {
  const message = socketError || sourceError
  return (
    <section className={`status-strip ${message ? 'status-strip--error' : ''}`} role="status">
      <div>
        <span className={`status-dot ${socketStatus === 'streaming' ? 'status-dot--online' : ''}`} />
        <strong>{socketStatus.replaceAll('_', ' ')}</strong>
      </div>
      <p>
        {message ||
          'Local demonstration only. Candidate detection does not determine drowning or emergency status.'}
      </p>
    </section>
  )
}
