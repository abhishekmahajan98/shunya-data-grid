import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

afterEach(cleanup)

// jsdom has none of these. The grid only needs them to exist.
function toggle(el: HTMLElement, newState: 'open' | 'closed') {
  el.dispatchEvent(Object.assign(new Event('toggle'), { newState }))
}
HTMLElement.prototype.showPopover = function (this: HTMLElement) {
  toggle(this, 'open')
}
HTMLElement.prototype.hidePopover = function (this: HTMLElement) {
  toggle(this, 'closed')
}
Object.defineProperty(HTMLElement.prototype, 'innerText', {
  configurable: true,
  get(this: HTMLElement) {
    return this.textContent ?? ''
  },
})
globalThis.CSS ??= { escape: (value: string) => value.replace(/["\\]/g, '\\$&') } as typeof CSS
Object.defineProperty(navigator, 'clipboard', {
  configurable: true,
  value: { writeText: vi.fn(async () => {}), readText: vi.fn(async () => '') },
})
