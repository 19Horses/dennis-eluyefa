import { useEffect, useRef } from 'react';
import { COLORS } from '../constants';

const SIZE = 20;
const SIZE_PRESSED = 60;

export const useCircleCursor = (visible: boolean, pressed: boolean) => {
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef({ x: 0, y: 0 });

  // Keep the element mounted so showing never leaves a blank OS-cursor gap.
  useEffect(() => {
    const cursor = document.createElement('div');
    cursorRef.current = cursor;
    cursor.style.width = `${SIZE}px`;
    cursor.style.height = `${SIZE}px`;
    cursor.style.borderRadius = '50%';
    cursor.style.backgroundColor = COLORS.tertiary;
    cursor.style.position = 'fixed';
    cursor.style.left = '0px';
    cursor.style.top = '0px';
    cursor.style.transform = 'translate(-50%, -50%)';
    cursor.style.pointerEvents = 'none';
    cursor.style.zIndex = '9999';
    cursor.style.transition = 'width 200ms ease, height 200ms ease';
    cursor.style.display = 'none';
    document.body.appendChild(cursor);

    const onMove = (event: MouseEvent) => {
      posRef.current = { x: event.clientX, y: event.clientY };
      cursor.style.left = `${event.clientX}px`;
      cursor.style.top = `${event.clientY}px`;
    };

    window.addEventListener('mousemove', onMove);
    return () => {
      window.removeEventListener('mousemove', onMove);
      cursor.remove();
      if (cursorRef.current === cursor) {
        cursorRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    if (visible) {
      cursor.style.left = `${posRef.current.x}px`;
      cursor.style.top = `${posRef.current.y}px`;
      cursor.style.display = 'block';
    } else {
      cursor.style.display = 'none';
    }
  }, [visible]);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;
    const size = pressed ? SIZE_PRESSED : SIZE;
    cursor.style.width = `${size}px`;
    cursor.style.height = `${size}px`;
  }, [pressed, visible]);
};
