// Test setup for Vitest + jsdom
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});

// Mock ResizeObserver with parent container dimension propagation
if (typeof window !== 'undefined') {
  class MockResizeObserver {
    callback: ResizeObserverCallback;
    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
    }
    observe(target: Element) {
      const parent = target.parentElement as HTMLElement | null;

      // Extract width and height from target or parent container
      const targetStyleW = parseFloat((target as HTMLElement).style.width);
      const targetStyleH = parseFloat((target as HTMLElement).style.height);
      const parentStyleW = parent ? parseFloat(parent.style.width) : 0;
      const parentStyleH = parent ? parseFloat(parent.style.height) : 0;

      const width = targetStyleW || parentStyleW || target.clientWidth || parent?.clientWidth || 400;
      const height = targetStyleH || parentStyleH || target.clientHeight || parent?.clientHeight || 400;

      this.callback(
        [
          {
            target,
            contentRect: {
              width,
              height,
              top: 0,
              left: 0,
              bottom: height,
              right: width,
              x: 0,
              y: 0,
              toJSON: () => {},
            },
            borderBoxSize: [],
            contentBoxSize: [],
            devicePixelContentBoxSize: [],
          },
        ],
        this
      );
    }
    unobserve() {}
    disconnect() {}
  }

  window.ResizeObserver = window.ResizeObserver || (MockResizeObserver as unknown as typeof ResizeObserver);

  // Mock matchMedia
  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      media: '',
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));

  // Mock Web Speech API
  class MockSpeechRecognition {
    continuous = false;
    interimResults = false;
    lang = 'en-US';
    onstart: (() => void) | null = null;
    onend: (() => void) | null = null;
    onresult: ((event: unknown) => void) | null = null;
    onerror: ((event: unknown) => void) | null = null;
    start() {
      this.onstart?.();
    }
    stop() {
      this.onend?.();
    }
    abort() {
      this.onend?.();
    }
  }

  (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition =
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition || MockSpeechRecognition;
  (window as unknown as { webkitSpeechRecognition: unknown }).webkitSpeechRecognition =
    (window as unknown as { webkitSpeechRecognition: unknown }).webkitSpeechRecognition || MockSpeechRecognition;

  // Mock speechSynthesis
  window.speechSynthesis = window.speechSynthesis || {
    speaking: false,
    paused: false,
    pending: false,
    onvoiceschanged: null,
    speak: () => {},
    cancel: () => {},
    pause: () => {},
    resume: () => {},
    getVoices: () => [],
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  };

  // Mock AudioContext
  class MockAudioContext {
    createAnalyser() {
      return {
        fftSize: 64,
        smoothingTimeConstant: 0.5,
        frequencyBinCount: 32,
        getByteFrequencyData: (arr: Uint8Array) => arr.fill(0),
      };
    }
    createMediaStreamSource() {
      return {
        connect: () => {},
      };
    }
    close() {
      return Promise.resolve();
    }
  }

  (window as unknown as { AudioContext: unknown }).AudioContext =
    (window as unknown as { AudioContext: unknown }).AudioContext || MockAudioContext;

  // Mock scrollIntoView in jsdom
  if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
}
