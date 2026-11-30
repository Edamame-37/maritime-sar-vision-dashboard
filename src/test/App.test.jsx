import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import App from '../App.jsx'

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve({
        json: () =>
          Promise.resolve({
            status: 'PASS',
            model: 'YOLO11n SeaDronesSee',
            model_available: true,
          }),
      }),
    ),
  )
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      enumerateDevices: vi.fn(() => Promise.resolve([])),
      getUserMedia: vi.fn(),
    },
  })
})

it('renders source, pipeline, and safety controls', async () => {
  render(<App />)

  expect(screen.getByRole('heading', { name: 'Candidate Detection Console' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Start camera' })).toBeEnabled()
  expect(screen.getByText('Import video')).toBeVisible()
  expect(screen.getByLabelText('Spatial mode')).toHaveValue('full_frame')
  expect(screen.getByText(/not an operational SAR decision system/i)).toBeVisible()
  await waitFor(() => expect(screen.getByText('Frozen model ready')).toBeVisible())
})
