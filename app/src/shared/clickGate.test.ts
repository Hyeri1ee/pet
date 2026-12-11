import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createClickGate } from './clickGate'

describe('createClickGate', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  const make = () => {
    const onSingle = vi.fn(), onDouble = vi.fn()
    return { onSingle, onDouble, gate: createClickGate({ delayMs: 250, onSingle, onDouble }) }
  }

  it('단일 클릭 → single 1회', () => {
    const { gate, onSingle, onDouble } = make()
    gate.click()
    vi.advanceTimersByTime(250)
    expect(onSingle).toHaveBeenCalledTimes(1)
    expect(onDouble).not.toHaveBeenCalled()
  })

  it('더블클릭 → double 1회, single 0회', () => {
    const { gate, onSingle, onDouble } = make()
    gate.click()
    vi.advanceTimersByTime(100)
    gate.click()
    vi.advanceTimersByTime(1000)
    expect(onDouble).toHaveBeenCalledTimes(1)
    expect(onSingle).not.toHaveBeenCalled()
  })

  it('느린 두 클릭 → single 2회', () => {
    const { gate, onSingle, onDouble } = make()
    gate.click()
    vi.advanceTimersByTime(300)
    gate.click()
    vi.advanceTimersByTime(300)
    expect(onSingle).toHaveBeenCalledTimes(2)
    expect(onDouble).not.toHaveBeenCalled()
  })
})
