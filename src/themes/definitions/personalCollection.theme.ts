import type { ThemeConfig } from '../types';

export const personalCollectionTheme: ThemeConfig = {
  id: 'personal-collection',
  name: 'Personal Collection',
  surfaceBgColor: '#FDF5E8',
  sky: {
    mode: 'elements',
    containerClassName: 'landing-sky-elements bg-[#FDF5E8]',
    backdrop: {
      mobileSrc: 'assets/themes/personal-collection/landing-sky-mobile.webp',
      desktopWideSrc: 'assets/themes/personal-collection/landing-sky-wide.webp',
      alt: 'Tropical foliage and sky'
    },
    elements: [
      {
        id: 's1-andean-motmot',
        src: 'assets/themes/personal-collection/s1-andean-motmot.webp',
        alt: 'Andean Motmot illustration',
        className: 'theme-bird bird-s1'
      },
      {
        id: 's2-pink-headed-warbler',
        src: 'assets/themes/personal-collection/s2-pink-headed-warbler.webp',
        alt: 'Pink-headed Warbler illustration',
        className: 'theme-bird bird-s2'
      },
      {
        id: 's3-collared-aracari',
        src: 'assets/themes/personal-collection/s3-collared-aracari.webp',
        alt: 'Collared Aracari illustration',
        className: 'theme-bird bird-s3'
      }
    ]
  },
  ground: {
    mode: 'elements',
    containerClassName: 'landing-ground-elements bg-[#FDF5E8]',
    backdrop: {
      mobileSrc: 'assets/themes/personal-collection/landing-ground-mobile.webp',
      desktopWideSrc: 'assets/themes/personal-collection/landing-ground-wide.webp',
      alt: 'Tropical flora, flowers, and ground foliage'
    },
    elements: [
      {
        id: 'g1-roseate-spoonbill',
        src: 'assets/themes/personal-collection/g1-roseate-spoonbill.webp',
        alt: 'Roseate Spoonbill illustration',
        className: 'theme-bird bird-g1'
      },
      {
        id: 'g2-marvelous-spatuletail',
        src: 'assets/themes/personal-collection/g2-marvelous-spatuletail.webp',
        alt: 'Marvelous Spatuletail illustration',
        className: 'theme-bird bird-g2'
      }
    ]
  }
} as const;
