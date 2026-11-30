export function InferenceSettings({ settings, onChange, disabled }) {
  const update = (key, value) => onChange({ ...settings, [key]: value })
  return (
    <section className="panel settings-panel" aria-labelledby="settings-heading">
      <div className="panel-heading">
        <div>
          <p className="section-kicker">PIPELINE</p>
          <h2 id="settings-heading">Inference settings</h2>
        </div>
      </div>

      <label className="field-label" htmlFor="inference-mode">
        Spatial mode
      </label>
      <div className="select-wrap">
        <select
          id="inference-mode"
          value={settings.mode}
          disabled={disabled}
          onChange={(event) => update('mode', event.target.value)}
        >
          <option value="full_frame">Full frame</option>
          <option value="fixed">Fixed tiling</option>
          <option value="adaptive">Adaptive tiling</option>
        </select>
      </div>

      <div className="settings-grid">
        <label>
          <span className="field-label">Confidence</span>
          <input
            type="number"
            min="0.05"
            max="0.95"
            step="0.05"
            value={settings.confidence}
            disabled={disabled}
            onChange={(event) => update('confidence', Number(event.target.value))}
          />
        </label>
        <label>
          <span className="field-label">Image size</span>
          <span className="select-wrap">
            <select
              value={settings.imgsz}
              disabled={disabled}
              onChange={(event) => update('imgsz', Number(event.target.value))}
            >
              <option value="640">640</option>
              <option value="960">960</option>
              <option value="1280">1280</option>
            </select>
          </span>
        </label>
      </div>

      <label className="field-label" htmlFor="compute-device">
        Compute device
      </label>
      <div className="select-wrap">
        <select
          id="compute-device"
          value={settings.device}
          disabled={disabled}
          onChange={(event) => update('device', event.target.value)}
        >
          <option value="auto">Auto</option>
          <option value="cpu">CPU</option>
          <option value="cuda:0">CUDA 0</option>
        </select>
      </div>

      <label className="toggle-row">
        <input
          type="checkbox"
          checked={settings.temporalEnabled}
          disabled={disabled}
          onChange={(event) => update('temporalEnabled', event.target.checked)}
        />
        <span>
          <strong>Temporal state</strong>
          <small>ByteTrack with EMA confirmation</small>
        </span>
      </label>
      {disabled && <p className="field-note">Stop the active source to change pipeline settings.</p>}
    </section>
  )
}
