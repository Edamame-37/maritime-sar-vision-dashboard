function metric(value, digits = 1) {
  return Number.isFinite(value) ? value.toFixed(digits) : '—'
}

export function MetricsPanel({ metrics }) {
  const cards = [
    ['Candidates', metrics.detection_count ?? 0, 'decision threshold'],
    ['Confirmed', metrics.confirmed_track_count ?? 0, 'temporal tracks'],
    ['Processing', `${metric(metrics.processing_fps, 2)} FPS`, 'current round trip'],
    ['Latency', `${metric(metrics.latency_ms)} ms`, 'backend processing'],
    ['Tiles', metrics.tile_count ?? 0, metrics.scan_mode || 'idle'],
    ['Frame', metrics.frame_index == null ? '—' : metrics.frame_index + 1, 'latest result'],
  ]
  return (
    <section className="metrics-grid" aria-label="Inference metrics">
      {cards.map(([label, value, note]) => (
        <article className="metric-card" key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
          <small>{note}</small>
        </article>
      ))}
    </section>
  )
}
