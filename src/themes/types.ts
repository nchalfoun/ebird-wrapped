export type ThemeId = 'original' | 'personal-collection' | (string & {});

export interface StripSceneConfig {
  mode: 'strip';
  mobileSrc: string;
  desktopWideSrc: string;
  alt?: string;
  aspectRatioMobile?: string;
  aspectRatioDesktop?: string;
  containerClassName?: string;
}

export interface SceneElementConfig {
  id: string;
  src: string;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
}

export interface ElementsSceneConfig {
  mode: 'elements';
  backdrop?: {
    mobileSrc: string;
    desktopWideSrc: string;
    alt?: string;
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
