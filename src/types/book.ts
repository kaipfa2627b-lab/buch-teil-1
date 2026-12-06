export type BindingFinishId = 'midnight-linen' | 'oxblood-leather' | 'sage-buckram' | 'ivory-vellum';

export type CameraPresetId = 'pov' | 'reading' | 'studio' | 'spine' | 'top';

export interface BindingFinish {
  id: BindingFinishId;
  label: string;
  coverColor: string;
  spineColor: string;
  foilColor: string;
  endpaperColor: string;
  endpaperAccent: string;
  ribbonColor: string;
  roughness: number;
  metalness: number;
  grainType: 'leather' | 'linen' | 'vellum';
  swatchHex: string;
}

export interface BookPageData {
  id: string;
  chapterTitle?: string;
  runningHeader?: string;
  body: string;
  dropCap?: boolean;
  illustration?: 'compass' | 'architecture' | 'botanical' | 'orbit' | 'none';
  customImageUrl?: string;
  fullPageImageUrl?: string;
  quote?: string;
}

export interface BookDocument {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  edition: string;
  blurb: string;
  coverImageUrl?: string;
  pages: BookPageData[]; // Even count recommended; padded automatically if needed
}
