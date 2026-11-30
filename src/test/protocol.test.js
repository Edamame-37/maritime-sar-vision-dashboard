import { describe, expect, it } from 'vitest'
import { configureMessage, frameMessage, sanitizeSourceId, websocketUrl } from '../utils/protocol.js'

describe('WebSocket protocol helpers', () => {
  it('builds a secure URL when the page uses HTTPS', () => {
    expect(websocketUrl({ protocol: 'https:', host: 'demo.test' })).toBe(
      'wss://demo.test/ws/inference',
    )
  })

  it('sanitizes source identifiers and serializes settings', () => {
    const message = configureMessage('video My Clip.mp4', {
      mode: 'adaptive',
      confidence: 0.3,
      imgsz: 640,
      device: 'cpu',
      temporalEnabled: true,
    })
    expect(message.source_id).toBe('video-My-Clip.mp4')
    expect(message.temporal_enabled).toBe(true)
    expect(sanitizeSourceId('***')).toBe('browser-source')
  })

  it('clamps negative timestamps', () => {
    expect(frameMessage(4, -1)).toEqual({ type: 'frame', frame_index: 4, timestamp_s: 0 })
  })
})
