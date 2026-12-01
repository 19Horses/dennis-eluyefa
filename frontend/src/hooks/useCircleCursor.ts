import { useEffect, useRef } from 'react';
import { COLORS } from '../constants';

const SIZE = 20;
const SIZE_PRESSED = 60;

export const useCircleCursor = (visible: boolean, pressed: boolean) => {
  const cursorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!visible) return;
    const cursor = document.createElement('div');
    cursorRef.current = cursor;
    cursor.style.width = `${SIZE}px`;
    cursor.style.height = `${SIZE}px`;
    cursor.style.borderRadius = '50%';
    cursor.style.backgroundColor = COLORS.tertiary;
    cursor.style.position = 'fixed';
    cursor.style.top = '0px';
    cursor.style.left = '0px';
    cursor.style.transform = 'translate(-50%, -50%)';
    cursor.style.pointerEvents = 'none';
    cursor.style.zIndex = '9999';
    cursor.style.transition = 'width 200ms ease, height 200ms ease';
    document.body.appendChild(cursor);

    const onMove = (e: MouseEvent) => {
      cursor.style.left = `${e.clientX}px`;
      cursor.style.top = `${e.clientY}px`;
    };
    window.addEventListener('mousemove', onMove);

    return () => {
      window.removeEventListener('mousemove', onMove);
      document.body.removeChild(cursor);
      cursorRef.current = null;
    };
  }, [visible]);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;
    const size = pressed ? SIZE_PRESSED : SIZE;
    cursor.style.width = `${size}px`;
    cursor.style.height = `${size}px`;
  }, [pressed, visible]);
};
