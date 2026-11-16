export type ThemeId = 'original' | 'personal-collection' | (string & {});

export interface StripSceneConfig {
  mode: 'strip';
  mobileSrc: string;
  desktopWideSrc: string;
  alt?: string;
  aspectRatioMobile?: string;
  aspectRatioDesktop?: string;
  containerClassName?: string;
  fetchPriority?: 'high' | 'low' | 'auto';
  mobileWidth?: number;
  mobileHeight?: number;
  desktopWidth?: number;
  desktopHeight?: number;
}

export interface SceneElementConfig {
  id: string;
  src: string;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  mobileSrc?: string;
  desktopSrc?: string;
  mobileWidth?: number;
  mobileHeight?: number;
  desktopWidth?: number;
  desktopHeight?: number;
  sizes?: string;
  fetchPriority?: 'high' | 'low' | 'auto';
}

export interface ElementsSceneConfig {
  mode: 'elements';
  backdrop?: {
    mobileSrc: string;
    desktopWideSrc: string;
    alt?: string;
    fetchPriority?: 'high' | 'low' | 'auto';
    mobileWidth?: number;
    mobileHeight?: number;
    desktopWidth?: number;
    desktopHeight?: number;
  };
  elements: readonly SceneElementConfig[];
  containerClassName?: string;
}

export type SceneConfig = StripSceneConfig | ElementsSceneConfig;

export interface ThemeConfig {
  readonly id: ThemeId;
  readonly name: string;
  readonly surfaceBgColor?: string;
  readonly sky: SceneConfig;
  readonly ground: SceneConfig;
}
