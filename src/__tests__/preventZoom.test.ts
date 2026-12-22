import { describe, expect, it, afterEach } from 'vitest';
import { installZoomPrevention } from '../utils/preventZoom';

describe('installZoomPrevention', () => {
  let cleanup: (() => void) | undefined;

  afterEach(() => {
    cleanup?.();
    cleanup = undefined;
  });

  it('blocks wheel zoom when Ctrl or Meta is pressed, but allows normal scrolling', () => {
    cleanup = installZoomPrevention();

    const ctrlWheel = new WheelEvent('wheel', { ctrlKey: true, cancelable: true });
    window.dispatchEvent(ctrlWheel);
    expect(ctrlWheel.defaultPrevented).toBe(true);

    const metaWheel = new WheelEvent('wheel', { metaKey: true, cancelable: true });
    window.dispatchEvent(metaWheel);
    expect(metaWheel.defaultPrevented).toBe(true);

    const normalWheel = new WheelEvent('wheel', { cancelable: true });
    window.dispatchEvent(normalWheel);
    expect(normalWheel.defaultPrevented).toBe(false);
  });

  it('blocks Ctrl/Meta zoom keyboard shortcuts without blocking normal shortcuts', () => {
    cleanup = installZoomPrevention();

    for (const init of [
      { key: '+', ctrlKey: true },
      { key: '=', ctrlKey: true, code: 'Equal' },
      { key: '-', ctrlKey: true, code: 'Minus' },
      { key: '_', metaKey: true },
      { key: '0', metaKey: true, code: 'Digit0' },
      { key: '+', ctrlKey: true, code: 'NumpadAdd' },
      { key: '-', ctrlKey: true, code: 'NumpadSubtract' },
      { key: '0', ctrlKey: true, code: 'Numpad0' },
    ]) {
      const event = new KeyboardEvent('keydown', { ...init, cancelable: true });
      window.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }

    const copyEvent = new KeyboardEvent('keydown', { key: 'c', ctrlKey: true, cancelable: true });
    window.dispatchEvent(copyEvent);
    expect(copyEvent.defaultPrevented).toBe(false);

    const plainPlus = new KeyboardEvent('keydown', { key: '+', cancelable: true });
    window.dispatchEvent(plainPlus);
    expect(plainPlus.defaultPrevented).toBe(false);
  });

  it('blocks Safari gesture events', () => {
    cleanup = installZoomPrevention();

    for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
      const event = new Event(type, { cancelable: true });
      document.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
  });

  it('blocks multi-touch pinch move events while allowing single-touch scrolling', () => {
    cleanup = installZoomPrevention();

    const multiTouch = new Event('touchmove', { cancelable: true });
    Object.defineProperty(multiTouch, 'touches', { value: [{}, {}] });
    window.dispatchEvent(multiTouch);
    expect(multiTouch.defaultPrevented).toBe(true);

    const singleTouch = new Event('touchmove', { cancelable: true });
    Object.defineProperty(singleTouch, 'touches', { value: [{}] });
    window.dispatchEvent(singleTouch);
    expect(singleTouch.defaultPrevented).toBe(false);
  });

  it('removes all listeners on cleanup', () => {
    cleanup = installZoomPrevention();
    cleanup();
    cleanup = undefined;

    const ctrlWheel = new WheelEvent('wheel', { ctrlKey: true, cancelable: true });
    window.dispatchEvent(ctrlWheel);
    expect(ctrlWheel.defaultPrevented).toBe(false);

    const zoomKey = new KeyboardEvent('keydown', { key: '=', ctrlKey: true, cancelable: true });
    window.dispatchEvent(zoomKey);
    expect(zoomKey.defaultPrevented).toBe(false);

    const gesture = new Event('gesturestart', { cancelable: true });
    document.dispatchEvent(gesture);
    expect(gesture.defaultPrevented).toBe(false);

    const multiTouch = new Event('touchmove', { cancelable: true });
    Object.defineProperty(multiTouch, 'touches', { value: [{}, {}] });
    window.dispatchEvent(multiTouch);
    expect(multiTouch.defaultPrevented).toBe(false);
  });
});
