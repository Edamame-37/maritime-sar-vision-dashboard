import { useCallback, useEffect, useRef, useState } from 'react'
import { configureMessage, frameMessage, websocketUrl } from '../utils/protocol.js'

const EMPTY_METRICS = {
  detection_count: 0,
  raw_detection_count: 0,
  confirmed_track_count: 0,
  track_count: 0,
  processing_fps: null,
  latency_ms: null,
  model_latency_ms: null,
  scan_mode: 'idle',
  tile_count: 0,
  forward_calls: 0,
  frame_index: null,
}

export function useInferenceSocket() {
  const socketRef = useRef(null)
  const resultRef = useRef(null)
  const objectUrlRef = useRef(null)
  const awaitingRef = useRef(false)
  const [status, setStatus] = useState('disconnected')
  const [error, setError] = useState('')
  const [metrics, setMetrics] = useState(EMPTY_METRICS)
  const [annotatedUrl, setAnnotatedUrl] = useState('')
  const [canSend, setCanSend] = useState(false)

  const disconnect = useCallback(() => {
    const socket = socketRef.current
    socketRef.current = null
    if (socket && socket.readyState < WebSocket.CLOSING) {
      socket.close(1000, 'source stopped')
    }
    awaitingRef.current = false
    resultRef.current = null
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
    setAnnotatedUrl('')
    setCanSend(false)
    setStatus('disconnected')
  }, [])

  const connect = useCallback(
    (sourceId, settings) => {
      disconnect()
      setError('')
      setMetrics(EMPTY_METRICS)
      setStatus('connecting')
      const socket = new WebSocket(websocketUrl())
      socket.binaryType = 'blob'
      socketRef.current = socket
      socket.addEventListener('open', () => {
        socket.send(JSON.stringify(configureMessage(sourceId, settings)))
      })
      socket.addEventListener('message', (event) => {
        if (typeof event.data === 'string') {
          const message = JSON.parse(event.data)
          if (message.type === 'error') {
            setError(message.message)
            setStatus('error')
            awaitingRef.current = false
            setCanSend(false)
            return
          }
          if (message.type === 'status') {
            setStatus(message.status)
            if (message.status === 'ready') {
              setCanSend(true)
            }
            return
          }
          if (message.type === 'result') {
            resultRef.current = message
            setMetrics(message)
          }
          return
        }
        if (event.data instanceof Blob) {
          if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current)
          }
          objectUrlRef.current = URL.createObjectURL(event.data)
          setAnnotatedUrl(objectUrlRef.current)
          awaitingRef.current = false
          setCanSend(true)
          setStatus('streaming')
        }
      })
      socket.addEventListener('error', () => {
        setError('Unable to connect to the local inference backend.')
        setStatus('error')
        setCanSend(false)
      })
      socket.addEventListener('close', () => {
        awaitingRef.current = false
        setCanSend(false)
        setStatus((current) => (current === 'error' ? current : 'disconnected'))
      })
    },
    [disconnect],
  )

  const sendFrame = useCallback(async (blob, frameIndex, timestampSeconds) => {
    const socket = socketRef.current
    if (
      !blob ||
      awaitingRef.current ||
      !socket ||
      socket.readyState !== WebSocket.OPEN
    ) {
      return false
    }
    awaitingRef.current = true
    setCanSend(false)
    socket.send(JSON.stringify(frameMessage(frameIndex, timestampSeconds)))
    socket.send(await blob.arrayBuffer())
    return true
  }, [])

  useEffect(
    () => () => {
      disconnect()
    },
    [disconnect],
  )

  return { connect, disconnect, sendFrame, status, error, metrics, annotatedUrl, canSend }
}
