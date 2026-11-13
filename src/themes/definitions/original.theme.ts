import type { ThemeConfig } from '../types';

export const originalTheme: ThemeConfig = {
  id: 'original',
  name: 'Original Storybook',
  surfaceBgColor: '#FDF5E8',
  sky: {
    mode: 'strip',
    mobileSrc: 'assets/landing/landing-sky.png',
    desktopWideSrc: 'assets/landing/landing-sky-wide.png',
    aspectRatioMobile: '1050 / 365',
    aspectRatioDesktop: '2200 / 355'
  },
  ground: {
    mode: 'strip',
    mobileSrc: 'assets/landing/landing-ground.png',
    desktopWideSrc: 'assets/landing/landing-ground-wide.png',
    aspectRatioMobile: '1050 / 498',
    aspectRatioDesktop: '2640 / 490'
  }
} as const;
