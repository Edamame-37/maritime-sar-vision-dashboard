export function SourceControls({
  devices,
  selectedDevice,
  onDeviceChange,
  onStartCamera,
  onVideoFile,
  onPlay,
  onPause,
  onStop,
  sourceType,
  playing,
}) {
  return (
    <section className="panel source-panel" aria-labelledby="source-heading">
      <div className="panel-heading">
        <div>
          <p className="section-kicker">INPUT</p>
          <h2 id="source-heading">Source control</h2>
        </div>
        <span className="source-mode">{sourceType === 'none' ? 'IDLE' : sourceType.toUpperCase()}</span>
      </div>

      <label className="field-label" htmlFor="camera-device">
        Camera device
      </label>
      <div className="select-wrap">
        <select
          id="camera-device"
          value={selectedDevice}
          onChange={(event) => onDeviceChange(event.target.value)}
        >
          <option value="">Default camera</option>
          {devices.map((device, index) => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label || `Camera ${index + 1}`}
            </option>
          ))}
        </select>
      </div>

      <div className="button-stack">
        <button className="button button--primary" type="button" onClick={onStartCamera}>
          Start camera
        </button>
        <label className="button button--secondary file-button">
          Import video
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/x-msvideo,.mkv"
            onChange={(event) => onVideoFile(event.target.files?.[0] || null)}
          />
        </label>
      </div>

      <div className="transport-controls" aria-label="Playback controls">
        <button type="button" onClick={onPlay} disabled={sourceType === 'none' || playing}>
          Play
        </button>
        <button type="button" onClick={onPause} disabled={!playing}>
          Pause
        </button>
        <button type="button" onClick={onStop} disabled={sourceType === 'none'}>
          Stop
        </button>
      </div>
    </section>
  )
}
