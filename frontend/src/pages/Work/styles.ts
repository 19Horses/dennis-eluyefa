import { css, styled } from 'styled-components';
import { COLORS, PAGE_BG_TRANSITION_MS } from '../../constants';
import {
  fadeIn,
  fadeInOpacity,
  fadeOut,
  fadeOutDown,
} from '../../../styles/animations';

/** Fade duration for others, then again for the selected card */
export const WORK_EXIT_MS = 450;

export const WorkWrapper = styled.div<{
  $fadeBottom: number;
  $background: string;
}>`
  position: relative;
  background-color: ${({ $background }) => $background};
  transition: background-color ${PAGE_BG_TRANSITION_MS / 1000}s ease;
  width: 100%;
  height: 100%;
  overflow: hidden;

  /* Mobile-only bottom edge fade — no top header shadow */
  &::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 2;
    pointer-events: none;
    transition: opacity 0.3s ease, height 0.3s ease;
    background: linear-gradient(
      to top,
      ${({ $background }) => $background},
      transparent
    );
    opacity: ${({ $fadeBottom }) => $fadeBottom / 1.4};
    height: ${({ $fadeBottom }) => $fadeBottom * 6}%;
  }

  @media (min-width: 769px) {
    height: auto;
    overflow: visible;

    &::after {
      display: none;
    }
  }
`;

export const WorkContainer = styled.div`
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 0.5rem;
  gap: 0.5rem;
  overflow: auto;
  cursor: pointer;

  @media (max-width: 1024px) {
    grid-template-columns: repeat(3, 1fr);
    padding: 0.6rem;
    gap: 0.6rem;
  }

  @media (max-width: 768px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    padding: 0.4rem;
    gap: 0.4rem;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior-x: none;
    touch-action: pan-y;
  }

  @media (min-width: 769px) {
    height: auto;
    overflow: visible;
  }

  &::-webkit-scrollbar {
    display: none;
  }

  & {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
`;
export const ProjectTitle = styled.p`
  font-family: 'Helvetica Neue Bold', sans-serif;
  font-size: 2rem;
  font-weight: bold;
  opacity: 0;
  transition: opacity 0.4s ease;
  position: absolute;
  max-width: 75%;
  margin: 0;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: ${COLORS.secondary};
  z-index: 2;
  padding: 0;
  text-align: center;
  cursor: pointer;
  pointer-events: none;

  @media (max-width: 768px) {
    font-size: 1.1rem;
    line-height: 1.15;
    width: 85%;
    max-width: 85%;
    overflow-wrap: anywhere;
    hyphens: auto;
  }

  &::selection {
    background-color: transparent;
  }
`;

export const ProjectImage = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
  display: block;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-user-drag: none;
  pointer-events: none;

  &::selection {
    background-color: transparent;
  }
`;

export const ProjectCard = styled.div<{
  $exitHide?: boolean;
  $exitKeep?: boolean;
  $exitSelected?: boolean;
}>`
  width: 100%;
  aspect-ratio: 4 / 5;
  cursor: pointer;
  position: relative;
  /* Avoid iOS double-tap-zoom delay eating the first tap */
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  opacity: 0;
  animation: ${fadeIn} 0.6s ease forwards;

  ${({ $exitHide }) =>
    $exitHide &&
    css`
      animation: ${fadeOut} ${WORK_EXIT_MS / 1000}s ease forwards;
      pointer-events: none;
    `}

  ${({ $exitKeep, $exitSelected }) =>
    ($exitKeep || $exitSelected) &&
    css`
      animation: none;
      opacity: 1;
      pointer-events: none;
      z-index: 3;

      &::before {
        background-color: rgba(0, 0, 0, 0.5);
      }

      ${ProjectTitle} {
        opacity: 1;
      }
    `}

  ${({ $exitSelected }) =>
    $exitSelected &&
    css`
      animation: ${fadeOut} ${WORK_EXIT_MS / 1000}s ease forwards;
    `}

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0);
    transition: background-color 0.4s ease;
    z-index: 1;
    pointer-events: none;
  }

  /* Hover-only devices — sticky :hover on touch steals the first tap */
  @media (hover: hover) and (pointer: fine) {
    &:hover {
      &::before {
        background-color: rgba(0, 0, 0, 0.5);
      }

      ${ProjectImage} {
        transform: scale(0.95);
      }

      ${ProjectTitle} {
        opacity: 1;
      }
    }
  }
`;

export const OverlayRoot = styled.div<{
  $exiting?: boolean;
  $background?: string;
}>`
  position: fixed;
  inset: 0;
  z-index: 4;
  pointer-events: ${({ $exiting }) => ($exiting ? 'none' : 'auto')};
  /* Lock vertical Safari rubber-band; gallery still pans horizontally */
  overscroll-behavior: none;
  touch-action: pan-x;
  background-color: ${({ $background }) => $background ?? COLORS.primary};
  transition: background-color ${PAGE_BG_TRANSITION_MS}ms ease;
`;

/* Dim layer only — sibling to images so opacity fades independently */
export const OverlayDim = styled.div<{
  $exiting?: boolean;
  $exitDurationMs?: number;
  $opaque?: boolean;
  $background?: string;
}>`
  position: absolute;
  inset: 0;
  background: ${({ $opaque, $background }) =>
    $opaque ? $background ?? COLORS.primary : 'rgba(0, 0, 0, 0.78)'};
  transition: background-color 0.55s ease;
  cursor: pointer;
  animation-name: ${({ $exiting }) => ($exiting ? fadeOut : fadeInOpacity)};
  animation-duration: ${({ $exiting, $exitDurationMs }) =>
    $exiting ? `${($exitDurationMs ?? 450) / 1000}s` : '0.35s'};
  animation-timing-function: ease;
  animation-fill-mode: both;
`;

export const OverlayStage = styled.div<{ $mobile?: boolean }>`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: ${({ $mobile }) => ($mobile ? '0' : 'auto')};
  z-index: 1;
  display: flex;
  align-items: stretch;
  justify-content: center;
  /* Match WorkContainer padding so overlay images share the same inset */
  padding: ${({ $mobile }) => ($mobile ? '0' : '0.5rem')};
  box-sizing: border-box;
  height: ${({ $mobile }) => ($mobile ? '100%' : '86%')};
  min-height: 0;
  cursor: default;

  @media (max-width: 1024px) {
    padding: ${({ $mobile }) => ($mobile ? '0' : '0.6rem')};
  }
`;

export const OverlayScroller = styled.div<{ $mobile?: boolean }>`
  display: flex;
  flex-direction: row;
  align-items: stretch;
  /* Match WorkContainer gap */
  gap: ${({ $mobile }) => ($mobile ? '0' : '0.5rem')};
  width: 100%;
  height: 100%;
  padding: 0;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-behavior: ${({ $mobile }) => ($mobile ? 'smooth' : 'auto')};
  scroll-snap-type: ${({ $mobile }) => ($mobile ? 'x mandatory' : 'none')};
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: none;
  scrollbar-width: none;
  box-sizing: border-box;

  &::-webkit-scrollbar {
    display: none;
  }

  @media (max-width: 1024px) {
    gap: ${({ $mobile }) => ($mobile ? '0' : '0.6rem')};
  }
`;

export const OverlaySlide = styled.div<{
  $index: number;
  $reveal: boolean;
  $exiting: boolean;
  $mobile?: boolean;
}>`
  flex: ${({ $mobile }) => ($mobile ? '0 0 100%' : '0 0 auto')};
  width: ${({ $mobile }) => ($mobile ? '100%' : 'auto')};
  height: 100%;
  display: flex;
  align-items: ${({ $mobile }) => ($mobile ? 'center' : 'stretch')};
  justify-content: ${({ $mobile }) => ($mobile ? 'center' : 'flex-start')};
  box-sizing: border-box;
  padding: ${({ $mobile }) =>
    $mobile
      ? 'calc(3rem + env(safe-area-inset-top, 0px)) 0.25rem calc(2.75rem + env(safe-area-inset-bottom, 0px))'
      : '0'};
  scroll-snap-align: ${({ $mobile }) => ($mobile ? 'center' : 'none')};
  scroll-snap-stop: ${({ $mobile }) => ($mobile ? 'always' : 'normal')};
  opacity: ${({ $exiting }) => ($exiting ? 1 : 0)};
  animation-name: ${({ $exiting, $reveal }) =>
    $exiting ? fadeOutDown : $reveal ? fadeIn : 'none'};
  animation-duration: ${({ $exiting }) => ($exiting ? '0.45s' : '0.65s')};
  animation-timing-function: ease;
  animation-fill-mode: forwards;
  /* Exit together; entrance keeps stagger */
  animation-delay: ${({ $exiting, $reveal, $index }) =>
    $exiting ? '0s' : $reveal ? `${$index * 0.1}s` : '0s'};

  @media (prefers-reduced-motion: reduce) {
    opacity: ${({ $reveal, $exiting }) => ($reveal && !$exiting ? 1 : 0)};
    animation: none;
  }
`;

export const OverlaySlideImage = styled.img<{ $mobile?: boolean }>`
  height: ${({ $mobile }) => ($mobile ? 'auto' : '100%')};
  width: ${({ $mobile }) => ($mobile ? 'auto' : 'auto')};
  max-width: ${({ $mobile }) => ($mobile ? '100%' : 'none')};
  max-height: ${({ $mobile }) => ($mobile ? '100%' : 'none')};
  object-fit: ${({ $mobile }) => ($mobile ? 'contain' : 'initial')};
  display: block;
  user-select: none;
  -webkit-user-drag: none;
  pointer-events: none;

  &::selection {
    background-color: transparent;
  }
`;

export const OverlayCloseButton = styled.button<{
  $exiting?: boolean;
  $reveal?: boolean;
  $mobile?: boolean;
  $color?: string;
}>`
  position: absolute;
  right: ${({ $mobile }) =>
    $mobile ? 'max(0.75rem, env(safe-area-inset-right, 0px))' : '1.25rem'};
  top: ${({ $mobile }) =>
    $mobile ? 'calc(0.65rem + env(safe-area-inset-top, 0px))' : 'auto'};
  bottom: ${({ $mobile }) => ($mobile ? 'auto' : '0.85rem')};
  z-index: 5;
  border: 0;
  padding: 0;
  width: ${({ $mobile }) => ($mobile ? '2.25rem' : 'auto')};
  height: ${({ $mobile }) => ($mobile ? '2.25rem' : 'auto')};
  display: ${({ $mobile }) => ($mobile ? 'inline-flex' : 'block')};
  align-items: center;
  justify-content: center;
  background: transparent;
  color: ${({ $color }) => $color ?? COLORS.secondary};
  font-family: 'Helvetica Neue Bold', sans-serif;
  /* Mobile: match burger control (~2.25rem); desktop keeps large bottom × */
  font-size: ${({ $mobile }) =>
    $mobile ? '2.25rem' : 'clamp(2.8rem, 5vw, 4.5rem)'};
  font-weight: bold;
  line-height: 1;
  cursor: pointer;
  opacity: ${({ $exiting, $reveal }) => ($exiting || !$reveal ? 0 : 1)};
  pointer-events: ${({ $exiting, $reveal }) =>
    $exiting || !$reveal ? 'none' : 'auto'};
  transition: opacity 0.45s ease;

  &:hover {
    opacity: ${({ $exiting, $reveal }) => ($exiting || !$reveal ? 0 : 0.7)};
  }

  &:focus-visible {
    outline: 2px solid ${COLORS.tertiary};
    outline-offset: 2px;
    border-radius: 0;
  }
`;

export const OverlayCounter = styled.p<{
  $exiting?: boolean;
  $reveal?: boolean;
  $color?: string;
}>`
  position: fixed;
  right: max(0.75rem, env(safe-area-inset-right, 0px));
  bottom: max(0.75rem, env(safe-area-inset-bottom, 0px));
  z-index: 5;
  margin: 0;
  font-family: 'Helvetica Neue Bold', sans-serif;
  font-size: 1.2rem;
  font-weight: bold;
  line-height: 1;
  letter-spacing: 0.02em;
  color: ${({ $color }) => $color ?? COLORS.secondary};
  pointer-events: none;
  opacity: ${({ $exiting, $reveal }) => ($exiting || !$reveal ? 0 : 1)};
  transition: opacity 0.45s ease;

  &::selection {
    background-color: ${COLORS.secondary};
    color: ${COLORS.tertiary};
  }
`;
