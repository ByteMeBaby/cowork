import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Recharts' ResponsiveContainer uses ResizeObserver which JSDOM doesn't provide
class ResizeObserverMock {
  callback: ResizeObserverCallback;
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }
  observe(target: Element) {
    // Immediately invoke with the target's dimensions so Recharts renders
    this.callback(
      [
        {
          target,
          contentRect: { width: 500, height: 500 } as DOMRectReadOnly,
          borderBoxSize: [],
          contentBoxSize: [],
          devicePixelContentBoxSize: [],
        },
      ],
      this,
    );
  }
  unobserve() {
    // noop for JSDOM
  }
  disconnect() {
    // noop for JSDOM
  }
}

vi.stubGlobal("ResizeObserver", ResizeObserverMock);

// cmdk calls scrollIntoView which JSDOM doesn't support
Element.prototype.scrollIntoView = vi.fn();

// Radix UI Select uses pointer capture APIs which JSDOM doesn't support
Element.prototype.hasPointerCapture = vi.fn().mockReturnValue(false);
Element.prototype.setPointerCapture = vi.fn();
Element.prototype.releasePointerCapture = vi.fn();

afterEach(() => {
  cleanup();
});
