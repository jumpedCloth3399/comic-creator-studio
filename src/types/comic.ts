// Asset imports
import heroImg from '@/assets/characters/hero.png';
import villainImg from '@/assets/characters/villain.png';
import sidekickImg from '@/assets/characters/sidekick.png';
import cityBg from '@/assets/backgrounds/city.png';
import forestBg from '@/assets/backgrounds/forest.png';
import spaceBg from '@/assets/backgrounds/space.png';
import livingRoomBg from '@/assets/backgrounds/living-room.png';
import dungeonBg from '@/assets/backgrounds/dungeon.png';

export type AssetCategory = 'characters' | 'backgrounds' | 'props' | 'bubbles' | 'effects';

export type AnimationType = 'none' | 'float' | 'bounce' | 'shake' | 'pulse' | 'spin' | 'wiggle' | 'walk' | 'jump' | 'pop-in';

export interface Asset {
  id: string;
  name: string;
  category: AssetCategory;
  image?: string;
  emoji?: string;
  defaultAnimation?: AnimationType;
}

export interface PlacedElement {
  id: string;
  assetId: string;
  asset: Asset;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  animation: AnimationType;
  text?: string;
  color?: string;
}

export interface ComicPanel {
  id: string;
  elements: PlacedElement[];
  backgroundId?: string;
}

export type ViewMode = 'edit' | 'preview' | 'presentation';

// Asset data
export const CHARACTERS: Asset[] = [
  { id: 'hero', name: 'Hero', category: 'characters', image: heroImg, defaultAnimation: 'float' },
  { id: 'villain', name: 'Villain', category: 'characters', image: villainImg, defaultAnimation: 'bounce' },
  { id: 'sidekick', name: 'Sidekick', category: 'characters', image: sidekickImg, defaultAnimation: 'float' },
];

export const BACKGROUNDS: Asset[] = [
  { id: 'city', name: 'City Street', category: 'backgrounds', image: cityBg },
  { id: 'forest', name: 'Forest', category: 'backgrounds', image: forestBg },
  { id: 'space', name: 'Space', category: 'backgrounds', image: spaceBg },
  { id: 'living-room', name: 'Living Room', category: 'backgrounds', image: livingRoomBg },
  { id: 'dungeon', name: 'Dungeon', category: 'backgrounds', image: dungeonBg },
];

export const PROPS: Asset[] = [
  { id: 'car', name: 'Car', category: 'props', emoji: '🚗' },
  { id: 'sword', name: 'Sword', category: 'props', emoji: '⚔️' },
  { id: 'treasure', name: 'Treasure', category: 'props', emoji: '💎' },
  { id: 'computer', name: 'Computer', category: 'props', emoji: '💻' },
  { id: 'food', name: 'Food', category: 'props', emoji: '🍕' },
  { id: 'potion', name: 'Potion', category: 'props', emoji: '🧪' },
];

export const SPEECH_BUBBLES: Asset[] = [
  { id: 'normal', name: 'Normal', category: 'bubbles', defaultAnimation: 'pop-in' },
  { id: 'shout', name: 'Shout', category: 'bubbles', defaultAnimation: 'shake' },
  { id: 'thought', name: 'Thought', category: 'bubbles', defaultAnimation: 'float' },
  { id: 'whisper', name: 'Whisper', category: 'bubbles', defaultAnimation: 'none' },
];

export const EFFECTS: Asset[] = [
  { id: 'pow', name: 'POW!', category: 'effects', defaultAnimation: 'pulse' },
  { id: 'zap', name: 'ZAP!', category: 'effects', defaultAnimation: 'shake' },
  { id: 'heart', name: 'Heart', category: 'effects', emoji: '❤️', defaultAnimation: 'pulse' },
  { id: 'lightbulb', name: 'Idea', category: 'effects', emoji: '💡', defaultAnimation: 'pulse' },
  { id: 'music', name: 'Music', category: 'effects', emoji: '🎵', defaultAnimation: 'float' },
  { id: 'sparkles', name: 'Sparkles', category: 'effects', emoji: '✨', defaultAnimation: 'spin' },
  { id: 'boom', name: 'BOOM!', category: 'effects', defaultAnimation: 'shake' },
];

export const ALL_ASSETS = [...CHARACTERS, ...BACKGROUNDS, ...PROPS, ...SPEECH_BUBBLES, ...EFFECTS];

export const getAssetById = (id: string): Asset | undefined => {
  return ALL_ASSETS.find(asset => asset.id === id);
};

export const getBackgroundById = (id: string): Asset | undefined => {
  return BACKGROUNDS.find(bg => bg.id === id);
};

export const ANIMATION_OPTIONS: { value: AnimationType; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'float', label: 'Float' },
  { value: 'bounce', label: 'Bounce' },
  { value: 'shake', label: 'Shake' },
  { value: 'pulse', label: 'Pulse' },
  { value: 'spin', label: 'Spin' },
  { value: 'wiggle', label: 'Wiggle' },
  { value: 'walk', label: 'Walk' },
  { value: 'jump', label: 'Jump' },
  { value: 'pop-in', label: 'Pop In' },
];
