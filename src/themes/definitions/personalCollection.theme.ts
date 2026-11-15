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
      alt: 'Tropical foliage and sky',
      fetchPriority: 'high'
    },
    elements: [
      {
        id: 's1-andean-motmot',
        src: 'assets/themes/personal-collection/responsive/s1-andean-motmot-desktop.webp',
        mobileSrc: 'assets/themes/personal-collection/responsive/s1-andean-motmot-mobile.webp',
        desktopSrc: 'assets/themes/personal-collection/responsive/s1-andean-motmot-desktop.webp',
        mobileWidth: 330,
        desktopWidth: 396,
        sizes: '(min-width: 1024px) 198px, (min-width: 768px) 194px, 110px',
        alt: 'Andean Motmot illustration',
        className: 'theme-bird bird-s1',
        fetchPriority: 'low'
      },
      {
        id: 's2-pink-headed-warbler',
        src: 'assets/themes/personal-collection/responsive/s2-pink-headed-warbler-desktop.webp',
        mobileSrc: 'assets/themes/personal-collection/responsive/s2-pink-headed-warbler-mobile.webp',
        desktopSrc: 'assets/themes/personal-collection/responsive/s2-pink-headed-warbler-desktop.webp',
        mobileWidth: 186,
        desktopWidth: 246,
        sizes: '(min-width: 1024px) 123px, (min-width: 768px) 115px, 62px',
        alt: 'Pink-headed Warbler illustration',
        className: 'theme-bird bird-s2',
        fetchPriority: 'low'
      },
      {
        id: 's3-collared-aracari',
        src: 'assets/themes/personal-collection/responsive/s3-collared-aracari-desktop.webp',
        mobileSrc: 'assets/themes/personal-collection/responsive/s3-collared-aracari-mobile.webp',
        desktopSrc: 'assets/themes/personal-collection/responsive/s3-collared-aracari-desktop.webp',
        mobileWidth: 390,
        desktopWidth: 492,
        sizes: '(min-width: 1024px) 246px, (min-width: 768px) 252px, 130px',
        alt: 'Collared Aracari illustration',
        className: 'theme-bird bird-s3',
        fetchPriority: 'low'
      }
    ]
  },
  ground: {
    mode: 'elements',
    containerClassName: 'landing-ground-elements bg-[#FDF5E8]',
    backdrop: {
      mobileSrc: 'assets/themes/personal-collection/landing-ground-mobile.webp',
      desktopWideSrc: 'assets/themes/personal-collection/landing-ground-wide.webp',
      alt: 'Tropical flora, flowers, and ground foliage',
      fetchPriority: 'auto'
    },
    elements: [
      {
        id: 'g1-roseate-spoonbill',
        src: 'assets/themes/personal-collection/responsive/g1-roseate-spoonbill-desktop.webp',
        mobileSrc: 'assets/themes/personal-collection/responsive/g1-roseate-spoonbill-mobile.webp',
        desktopSrc: 'assets/themes/personal-collection/responsive/g1-roseate-spoonbill-desktop.webp',
        mobileWidth: 474,
        desktopWidth: 564,
        sizes: '(min-width: 1024px) 282px, (min-width: 768px) 288px, 158px',
        alt: 'Roseate Spoonbill illustration',
        className: 'theme-bird bird-g1',
        fetchPriority: 'low'
      },
      {
        id: 'g2-marvelous-spatuletail',
        src: 'assets/themes/personal-collection/responsive/g2-marvelous-spatuletail-desktop.webp',
        mobileSrc: 'assets/themes/personal-collection/responsive/g2-marvelous-spatuletail-mobile.webp',
        desktopSrc: 'assets/themes/personal-collection/responsive/g2-marvelous-spatuletail-desktop.webp',
        mobileWidth: 270,
        desktopWidth: 370,
        sizes: '(min-width: 1024px) 185px, (min-width: 768px) 160px, 90px',
        alt: 'Marvelous Spatuletail illustration',
        className: 'theme-bird bird-g2',
        fetchPriority: 'low'
      }
    ]
  }
} as const;
