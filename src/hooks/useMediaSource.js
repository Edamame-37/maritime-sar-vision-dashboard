import { useCallback, useEffect, useRef, useState } from 'react'
import { sanitizeSourceId } from '../utils/protocol.js'

export function useMediaSource() {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const objectUrlRef = useRef(null)
  const [devices, setDevices] = useState([])
  const [sourceType, setSourceType] = useState('none')
  const [sourceId, setSourceId] = useState('')
  const [sourceLabel, setSourceLabel] = useState('No source selected')
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState('')

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) {
      return
    }
    const available = await navigator.mediaDevices.enumerateDevices()
    setDevices(available.filter((device) => device.kind === 'videoinput'))
  }, [])

  const releaseMedia = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.pause()
      videoRef.current.srcObject = null
      videoRef.current.removeAttribute('src')
      videoRef.current.load()
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
  }, [])

  const stop = useCallback(() => {
    releaseMedia()
    setPlaying(false)
    setSourceType('none')
    setSourceId('')
    setSourceLabel('No source selected')
  }, [releaseMedia])

  const startCamera = useCallback(
    async (deviceId) => {
      stop()
      setError('')
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Camera access is not supported by this browser.')
        return
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            deviceId: deviceId ? { exact: deviceId } : undefined,
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        })
        streamRef.current = stream
        const video = videoRef.current
        video.srcObject = stream
        await video.play()
        const track = stream.getVideoTracks()[0]
        const label = track?.label || 'Browser camera'
        setSourceType('camera')
        setSourceId(sanitizeSourceId(`camera-${deviceId || 'default'}-${Date.now()}`))
        setSourceLabel(label)
        setPlaying(true)
        await refreshDevices()
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Unable to open camera.')
      }
    },
    [refreshDevices, stop],
  )

  const loadVideo = useCallback(
    (file) => {
      stop()
      setError('')
      if (!file) {
        return
      }
      const url = URL.createObjectURL(file)
      objectUrlRef.current = url
      const video = videoRef.current
      video.src = url
      video.load()
      setSourceType('video')
      setSourceId(sanitizeSourceId(`video-${file.name}-${Date.now()}`))
      setSourceLabel(file.name)
      setPlaying(false)
    },
    [stop],
  )

  const play = useCallback(async () => {
    if (!videoRef.current || sourceType === 'none') {
      return
    }
    await videoRef.current.play()
    setPlaying(true)
  }, [sourceType])

  const pause = useCallback(() => {
    videoRef.current?.pause()
    setPlaying(false)
  }, [])

  useEffect(() => {
    let active = true
    if (navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices
        .enumerateDevices()
        .then((available) => {
          if (active) {
            setDevices(available.filter((device) => device.kind === 'videoinput'))
          }
        })
        .catch(() => undefined)
    }
    return () => {
      active = false
      releaseMedia()
    }
  }, [releaseMedia])

  return {
    videoRef,
    devices,
    sourceType,
    sourceId,
    sourceLabel,
    playing,
    error,
    startCamera,
    loadVideo,
    play,
    pause,
    stop,
    setPlaying,
  }
}
