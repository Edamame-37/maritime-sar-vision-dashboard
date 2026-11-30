export function websocketUrl(locationLike = window.location) {
  const protocol = locationLike.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${locationLike.host}/ws/inference`
}

export function sanitizeSourceId(value) {
  const normalized = value.replace(/[^A-Za-z0-9_.-]+/g, '-').replace(/^-+|-+$/g, '')
  return (normalized || 'browser-source').slice(0, 128)
}

export function configureMessage(sourceId, settings) {
  return {
    type: 'configure',
    source_id: sanitizeSourceId(sourceId),
    mode: settings.mode,
    confidence: Number(settings.confidence),
    imgsz: Number(settings.imgsz),
    device: settings.device,
    temporal_enabled: Boolean(settings.temporalEnabled),
  }
}

export function frameMessage(frameIndex, timestampSeconds) {
  return {
    type: 'frame',
    frame_index: frameIndex,
    timestamp_s: Math.max(0, timestampSeconds),
  }
}
