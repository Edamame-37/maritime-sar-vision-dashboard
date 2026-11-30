import { useEffect, useRef, useState } from 'react'
import { Header } from './components/Header.jsx'
import { InferenceSettings } from './components/InferenceSettings.jsx'
import { MetricsPanel } from './components/MetricsPanel.jsx'
import { SourceControls } from './components/SourceControls.jsx'
import { StatusPanel } from './components/StatusPanel.jsx'
import { VideoStage } from './components/VideoStage.jsx'
import { useInferenceSocket } from './hooks/useInferenceSocket.js'
import { useMediaSource } from './hooks/useMediaSource.js'
import { captureVideoFrame } from './utils/frameCapture.js'

const DEFAULT_SETTINGS = {
  mode: 'full_frame',
  confidence: 0.25,
  imgsz: 640,
  device: 'auto',
  temporalEnabled: false,
}

export default function App() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [selectedDevice, setSelectedDevice] = useState('')
  const [backend, setBackend] = useState({ status: 'CHECKING', model: 'YOLO11n SeaDronesSee' })
  const frameIndexRef = useRef(0)
  const captureBusyRef = useRef(false)
  const media = useMediaSource()
  const inference = useInferenceSocket()
  const {
    connect,
    disconnect,
    sendFrame,
    canSend,
    status: inferenceStatus,
    error: inferenceError,
    metrics,
    annotatedUrl,
  } = inference

  useEffect(() => {
    let active = true
    fetch('/api/health')
      .then((response) => response.json())
      .then((payload) => active && setBackend(payload))
      .catch(() => active && setBackend({ status: 'FAIL', model: 'Backend offline' }))
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    frameIndexRef.current = 0
    if (media.sourceId) {
      connect(media.sourceId, settings)
    } else {
      disconnect()
    }
    return disconnect
  }, [media.sourceId, settings, connect, disconnect])

  useEffect(() => {
    if (!media.playing || !media.sourceId) {
      return undefined
    }
    let cancelled = false
    let animationFrame = 0

    const capture = async () => {
      if (
        !cancelled &&
        canSend &&
        !captureBusyRef.current &&
        media.videoRef.current
      ) {
        captureBusyRef.current = true
        try {
          const blob = await captureVideoFrame(media.videoRef.current)
          const video = media.videoRef.current
          const timestamp =
            media.sourceType === 'video' ? video.currentTime : performance.now() / 1000
          const sent = await sendFrame(blob, frameIndexRef.current, timestamp)
          if (sent) {
            frameIndexRef.current += 1
          }
        } finally {
          captureBusyRef.current = false
        }
      }
      if (!cancelled) {
        animationFrame = requestAnimationFrame(capture)
      }
    }
    animationFrame = requestAnimationFrame(capture)
    return () => {
      cancelled = true
      cancelAnimationFrame(animationFrame)
    }
  }, [
    canSend,
    sendFrame,
    media.playing,
    media.sourceId,
    media.sourceType,
    media.videoRef,
  ])

  const stop = () => {
    disconnect()
    media.stop()
  }

  return (
    <div className="app-shell">
      <Header backendStatus={backend.status} modelName={backend.model} />
      <main>
        <div className="control-column">
          <SourceControls
            devices={media.devices}
            selectedDevice={selectedDevice}
            onDeviceChange={setSelectedDevice}
            onStartCamera={() => media.startCamera(selectedDevice)}
            onVideoFile={media.loadVideo}
            onPlay={media.play}
            onPause={media.pause}
            onStop={stop}
            sourceType={media.sourceType}
            playing={media.playing}
          />
          <InferenceSettings
            settings={settings}
            onChange={setSettings}
            disabled={media.sourceType !== 'none'}
          />
        </div>
        <div className="analysis-column">
          <VideoStage
            videoRef={media.videoRef}
            sourceType={media.sourceType}
            sourceLabel={media.sourceLabel}
            annotatedUrl={annotatedUrl}
            onEnded={media.pause}
            onPlayingChange={media.setPlaying}
          />
          <MetricsPanel metrics={metrics} />
          <StatusPanel
            socketStatus={inferenceStatus}
            sourceError={media.error}
            socketError={inferenceError}
          />
        </div>
      </main>
      <footer>
        <span>LOCAL PIPELINE / NO TRAINING</span>
        <span>Candidate assistance only — not an operational SAR decision system</span>
      </footer>
    </div>
  )
}
