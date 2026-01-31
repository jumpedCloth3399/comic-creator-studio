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
  { id: 'knight', name: 'Knight', category: 'characters', emoji: '🧑‍⚖️', defaultAnimation: 'bounce' },
  { id: 'wizard', name: 'Wizard', category: 'characters', emoji: '🧙', defaultAnimation: 'float' },
  { id: 'ninja', name: 'Ninja', category: 'characters', emoji: '🥷', defaultAnimation: 'bounce' },
  { id: 'robot', name: 'Robot', category: 'characters', emoji: '🤖', defaultAnimation: 'walk' },
  { id: 'alien', name: 'Alien', category: 'characters', emoji: '👽', defaultAnimation: 'float' },
  { id: 'zombie', name: 'Zombie', category: 'characters', emoji: '🧟', defaultAnimation: 'walk' },
  { id: 'vampire', name: 'Vampire', category: 'characters', emoji: '🧛', defaultAnimation: 'float' },
  { id: 'ghost', name: 'Ghost', category: 'characters', emoji: '👻', defaultAnimation: 'float' },
  { id: 'dragon', name: 'Dragon', category: 'characters', emoji: '🐉', defaultAnimation: 'bounce' },
  { id: 'unicorn', name: 'Unicorn', category: 'characters', emoji: '🦄', defaultAnimation: 'float' },
  { id: 'fairy', name: 'Fairy', category: 'characters', emoji: '🧚', defaultAnimation: 'float' },
  { id: 'mermaid', name: 'Mermaid', category: 'characters', emoji: '🧜', defaultAnimation: 'float' },
  { id: 'superhero', name: 'Superhero', category: 'characters', emoji: '🦸', defaultAnimation: 'float' },
  { id: 'supervillain', name: 'Supervillain', category: 'characters', emoji: '🦹', defaultAnimation: 'bounce' },
  { id: 'pirate', name: 'Pirate', category: 'characters', emoji: '🏴‍☠️', defaultAnimation: 'walk' },
  { id: 'astronaut', name: 'Astronaut', category: 'characters', emoji: '🧑‍🚀', defaultAnimation: 'float' },
  { id: 'scientist', name: 'Scientist', category: 'characters', emoji: '🧑‍🔬', defaultAnimation: 'bounce' },
  { id: 'detective', name: 'Detective', category: 'characters', emoji: '🕵️', defaultAnimation: 'walk' },
  { id: 'chef', name: 'Chef', category: 'characters', emoji: '🧑‍🍳', defaultAnimation: 'bounce' },
  { id: 'artist', name: 'Artist', category: 'characters', emoji: '🧑‍🎨', defaultAnimation: 'float' },
  { id: 'musician', name: 'Musician', category: 'characters', emoji: '🧑‍🎤', defaultAnimation: 'bounce' },
  { id: 'farmer', name: 'Farmer', category: 'characters', emoji: '🧑‍🌾', defaultAnimation: 'walk' },
  { id: 'firefighter', name: 'Firefighter', category: 'characters', emoji: '🧑‍🚒', defaultAnimation: 'bounce' },
  { id: 'doctor', name: 'Doctor', category: 'characters', emoji: '🧑‍⚕️', defaultAnimation: 'walk' },
  { id: 'pilot', name: 'Pilot', category: 'characters', emoji: '🧑‍✈️', defaultAnimation: 'float' },
  { id: 'cat', name: 'Cat', category: 'characters', emoji: '🐱', defaultAnimation: 'bounce' },
  { id: 'dog', name: 'Dog', category: 'characters', emoji: '🐶', defaultAnimation: 'bounce' },
  { id: 'lion', name: 'Lion', category: 'characters', emoji: '🦁', defaultAnimation: 'walk' },
  { id: 'tiger', name: 'Tiger', category: 'characters', emoji: '🐯', defaultAnimation: 'walk' },
  { id: 'bear', name: 'Bear', category: 'characters', emoji: '🐻', defaultAnimation: 'walk' },
  { id: 'panda', name: 'Panda', category: 'characters', emoji: '🐼', defaultAnimation: 'bounce' },
  { id: 'monkey', name: 'Monkey', category: 'characters', emoji: '🐵', defaultAnimation: 'bounce' },
  { id: 'fox', name: 'Fox', category: 'characters', emoji: '🦊', defaultAnimation: 'walk' },
  { id: 'wolf', name: 'Wolf', category: 'characters', emoji: '🐺', defaultAnimation: 'walk' },
  { id: 'eagle', name: 'Eagle', category: 'characters', emoji: '🦅', defaultAnimation: 'float' },
  { id: 'owl', name: 'Owl', category: 'characters', emoji: '🦉', defaultAnimation: 'float' },
  { id: 'penguin', name: 'Penguin', category: 'characters', emoji: '🐧', defaultAnimation: 'walk' },
  { id: 'shark', name: 'Shark', category: 'characters', emoji: '🦈', defaultAnimation: 'float' },
  { id: 'octopus', name: 'Octopus', category: 'characters', emoji: '🐙', defaultAnimation: 'float' },
  { id: 'butterfly', name: 'Butterfly', category: 'characters', emoji: '🦋', defaultAnimation: 'float' },
  { id: 'bee', name: 'Bee', category: 'characters', emoji: '🐝', defaultAnimation: 'float' },
  { id: 'snail', name: 'Snail', category: 'characters', emoji: '🐌', defaultAnimation: 'walk' },
  { id: 'turtle', name: 'Turtle', category: 'characters', emoji: '🐢', defaultAnimation: 'walk' },
  { id: 'frog', name: 'Frog', category: 'characters', emoji: '🐸', defaultAnimation: 'jump' },
  { id: 'dinosaur', name: 'Dinosaur', category: 'characters', emoji: '🦖', defaultAnimation: 'walk' },
];

export const BACKGROUNDS: Asset[] = [
  { id: 'city', name: 'City Street', category: 'backgrounds', image: cityBg },
  { id: 'forest', name: 'Forest', category: 'backgrounds', image: forestBg },
  { id: 'space', name: 'Space', category: 'backgrounds', image: spaceBg },
  { id: 'living-room', name: 'Living Room', category: 'backgrounds', image: livingRoomBg },
  { id: 'dungeon', name: 'Dungeon', category: 'backgrounds', image: dungeonBg },
  { id: 'beach', name: 'Beach', category: 'backgrounds', emoji: '🏖️' },
  { id: 'mountain', name: 'Mountain', category: 'backgrounds', emoji: '🏔️' },
  { id: 'desert', name: 'Desert', category: 'backgrounds', emoji: '🏜️' },
  { id: 'ocean', name: 'Ocean', category: 'backgrounds', emoji: '🌊' },
  { id: 'castle', name: 'Castle', category: 'backgrounds', emoji: '🏰' },
  { id: 'farm', name: 'Farm', category: 'backgrounds', emoji: '🌾' },
  { id: 'volcano', name: 'Volcano', category: 'backgrounds', emoji: '🌋' },
  { id: 'island', name: 'Island', category: 'backgrounds', emoji: '🏝️' },
  { id: 'stadium', name: 'Stadium', category: 'backgrounds', emoji: '🏟️' },
  { id: 'hospital', name: 'Hospital', category: 'backgrounds', emoji: '🏥' },
  { id: 'school', name: 'School', category: 'backgrounds', emoji: '🏫' },
  { id: 'factory', name: 'Factory', category: 'backgrounds', emoji: '🏭' },
  { id: 'office', name: 'Office', category: 'backgrounds', emoji: '🏢' },
  { id: 'house', name: 'House', category: 'backgrounds', emoji: '🏠' },
  { id: 'tent', name: 'Campsite', category: 'backgrounds', emoji: '⛺' },
  { id: 'circus', name: 'Circus', category: 'backgrounds', emoji: '🎪' },
  { id: 'theater', name: 'Theater', category: 'backgrounds', emoji: '🎭' },
  { id: 'park', name: 'Park', category: 'backgrounds', emoji: '🌳' },
  { id: 'garden', name: 'Garden', category: 'backgrounds', emoji: '🌷' },
  { id: 'rainbow', name: 'Rainbow Sky', category: 'backgrounds', emoji: '🌈' },
  { id: 'night', name: 'Night Sky', category: 'backgrounds', emoji: '🌙' },
  { id: 'sunrise', name: 'Sunrise', category: 'backgrounds', emoji: '🌅' },
  { id: 'sunset', name: 'Sunset', category: 'backgrounds', emoji: '🌇' },
  { id: 'stars', name: 'Starry Night', category: 'backgrounds', emoji: '⭐' },
  { id: 'clouds', name: 'Cloudy Sky', category: 'backgrounds', emoji: '☁️' },
  { id: 'rain', name: 'Rainy Day', category: 'backgrounds', emoji: '🌧️' },
  { id: 'snow', name: 'Snow Scene', category: 'backgrounds', emoji: '❄️' },
  { id: 'thunder', name: 'Thunderstorm', category: 'backgrounds', emoji: '⛈️' },
  { id: 'foggy', name: 'Foggy', category: 'backgrounds', emoji: '🌫️' },
  { id: 'cave', name: 'Cave', category: 'backgrounds', emoji: '🕳️' },
  { id: 'jungle', name: 'Jungle', category: 'backgrounds', emoji: '🌴' },
  { id: 'arctic', name: 'Arctic', category: 'backgrounds', emoji: '🧊' },
  { id: 'underwater', name: 'Underwater', category: 'backgrounds', emoji: '🐠' },
  { id: 'library', name: 'Library', category: 'backgrounds', emoji: '📚' },
  { id: 'kitchen', name: 'Kitchen', category: 'backgrounds', emoji: '🍳' },
  { id: 'bedroom', name: 'Bedroom', category: 'backgrounds', emoji: '🛏️' },
  { id: 'bathroom', name: 'Bathroom', category: 'backgrounds', emoji: '🛁' },
  { id: 'garage', name: 'Garage', category: 'backgrounds', emoji: '🚗' },
  { id: 'airport', name: 'Airport', category: 'backgrounds', emoji: '✈️' },
  { id: 'train-station', name: 'Train Station', category: 'backgrounds', emoji: '🚂' },
  { id: 'spaceship', name: 'Spaceship', category: 'backgrounds', emoji: '🚀' },
  { id: 'moon', name: 'Moon Surface', category: 'backgrounds', emoji: '🌕' },
  { id: 'mars', name: 'Mars', category: 'backgrounds', emoji: '🔴' },
  { id: 'haunted', name: 'Haunted House', category: 'backgrounds', emoji: '👻' },
];

export const PROPS: Asset[] = [
  { id: 'car', name: 'Car', category: 'props', emoji: '🚗' },
  { id: 'sword', name: 'Sword', category: 'props', emoji: '⚔️' },
  { id: 'treasure', name: 'Treasure', category: 'props', emoji: '💎' },
  { id: 'computer', name: 'Computer', category: 'props', emoji: '💻' },
  { id: 'food', name: 'Food', category: 'props', emoji: '🍕' },
  { id: 'potion', name: 'Potion', category: 'props', emoji: '🧪' },
  { id: 'key', name: 'Key', category: 'props', emoji: '🔑' },
  { id: 'book', name: 'Book', category: 'props', emoji: '📖' },
  { id: 'phone', name: 'Phone', category: 'props', emoji: '📱' },
  { id: 'camera', name: 'Camera', category: 'props', emoji: '📷' },
  { id: 'flashlight', name: 'Flashlight', category: 'props', emoji: '🔦' },
  { id: 'magnifier', name: 'Magnifier', category: 'props', emoji: '🔍' },
  { id: 'bomb', name: 'Bomb', category: 'props', emoji: '💣' },
  { id: 'shield', name: 'Shield', category: 'props', emoji: '🛡️' },
  { id: 'bow', name: 'Bow', category: 'props', emoji: '🏹' },
  { id: 'wand', name: 'Magic Wand', category: 'props', emoji: '🪄' },
  { id: 'crystal-ball', name: 'Crystal Ball', category: 'props', emoji: '🔮' },
  { id: 'crown', name: 'Crown', category: 'props', emoji: '👑' },
  { id: 'ring', name: 'Ring', category: 'props', emoji: '💍' },
  { id: 'gift', name: 'Gift', category: 'props', emoji: '🎁' },
  { id: 'balloon', name: 'Balloon', category: 'props', emoji: '🎈' },
  { id: 'trophy', name: 'Trophy', category: 'props', emoji: '🏆' },
  { id: 'medal', name: 'Medal', category: 'props', emoji: '🥇' },
  { id: 'money', name: 'Money', category: 'props', emoji: '💰' },
  { id: 'gem', name: 'Gem', category: 'props', emoji: '💠' },
  { id: 'clock', name: 'Clock', category: 'props', emoji: '⏰' },
  { id: 'hourglass', name: 'Hourglass', category: 'props', emoji: '⏳' },
  { id: 'rocket', name: 'Rocket', category: 'props', emoji: '🚀' },
  { id: 'airplane', name: 'Airplane', category: 'props', emoji: '✈️' },
  { id: 'helicopter', name: 'Helicopter', category: 'props', emoji: '🚁' },
  { id: 'bike', name: 'Bicycle', category: 'props', emoji: '🚲' },
  { id: 'motorcycle', name: 'Motorcycle', category: 'props', emoji: '🏍️' },
  { id: 'boat', name: 'Boat', category: 'props', emoji: '⛵' },
  { id: 'anchor', name: 'Anchor', category: 'props', emoji: '⚓' },
  { id: 'guitar', name: 'Guitar', category: 'props', emoji: '🎸' },
  { id: 'piano', name: 'Piano', category: 'props', emoji: '🎹' },
  { id: 'microphone', name: 'Microphone', category: 'props', emoji: '🎤' },
  { id: 'headphones', name: 'Headphones', category: 'props', emoji: '🎧' },
  { id: 'tv', name: 'Television', category: 'props', emoji: '📺' },
  { id: 'radio', name: 'Radio', category: 'props', emoji: '📻' },
  { id: 'hammer', name: 'Hammer', category: 'props', emoji: '🔨' },
  { id: 'wrench', name: 'Wrench', category: 'props', emoji: '🔧' },
  { id: 'scissors', name: 'Scissors', category: 'props', emoji: '✂️' },
  { id: 'paintbrush', name: 'Paintbrush', category: 'props', emoji: '🖌️' },
  { id: 'pencil', name: 'Pencil', category: 'props', emoji: '✏️' },
  { id: 'envelope', name: 'Letter', category: 'props', emoji: '✉️' },
  { id: 'scroll', name: 'Scroll', category: 'props', emoji: '📜' },
  { id: 'map', name: 'Map', category: 'props', emoji: '🗺️' },
  { id: 'compass', name: 'Compass', category: 'props', emoji: '🧭' },
  { id: 'telescope', name: 'Telescope', category: 'props', emoji: '🔭' },
];

export const SPEECH_BUBBLES: Asset[] = [
  { id: 'normal', name: 'Normal', category: 'bubbles', defaultAnimation: 'pop-in' },
  { id: 'shout', name: 'Shout', category: 'bubbles', defaultAnimation: 'shake' },
  { id: 'thought', name: 'Thought', category: 'bubbles', defaultAnimation: 'float' },
  { id: 'whisper', name: 'Whisper', category: 'bubbles', defaultAnimation: 'none' },
  { id: 'angry', name: 'Angry', category: 'bubbles', defaultAnimation: 'shake' },
  { id: 'happy', name: 'Happy', category: 'bubbles', defaultAnimation: 'bounce' },
  { id: 'sad', name: 'Sad', category: 'bubbles', defaultAnimation: 'float' },
  { id: 'scared', name: 'Scared', category: 'bubbles', defaultAnimation: 'shake' },
  { id: 'surprised', name: 'Surprised', category: 'bubbles', defaultAnimation: 'pop-in' },
  { id: 'confused', name: 'Confused', category: 'bubbles', defaultAnimation: 'wiggle' },
  { id: 'excited', name: 'Excited', category: 'bubbles', defaultAnimation: 'bounce' },
  { id: 'sleepy', name: 'Sleepy', category: 'bubbles', defaultAnimation: 'float' },
  { id: 'love', name: 'Love', category: 'bubbles', defaultAnimation: 'pulse' },
  { id: 'singing', name: 'Singing', category: 'bubbles', defaultAnimation: 'bounce' },
  { id: 'question', name: 'Question', category: 'bubbles', defaultAnimation: 'pop-in' },
  { id: 'exclaim', name: 'Exclaim', category: 'bubbles', defaultAnimation: 'shake' },
  { id: 'whisper-left', name: 'Whisper Left', category: 'bubbles', defaultAnimation: 'none' },
  { id: 'whisper-right', name: 'Whisper Right', category: 'bubbles', defaultAnimation: 'none' },
  { id: 'shout-left', name: 'Shout Left', category: 'bubbles', defaultAnimation: 'shake' },
  { id: 'shout-right', name: 'Shout Right', category: 'bubbles', defaultAnimation: 'shake' },
  { id: 'thought-left', name: 'Thought Left', category: 'bubbles', defaultAnimation: 'float' },
  { id: 'thought-right', name: 'Thought Right', category: 'bubbles', defaultAnimation: 'float' },
  { id: 'narration', name: 'Narration', category: 'bubbles', defaultAnimation: 'none' },
  { id: 'caption', name: 'Caption', category: 'bubbles', defaultAnimation: 'none' },
  { id: 'burst', name: 'Burst', category: 'bubbles', defaultAnimation: 'pop-in' },
  { id: 'jagged', name: 'Jagged', category: 'bubbles', defaultAnimation: 'shake' },
  { id: 'cloud', name: 'Cloud', category: 'bubbles', defaultAnimation: 'float' },
  { id: 'rectangular', name: 'Rectangular', category: 'bubbles', defaultAnimation: 'none' },
  { id: 'oval', name: 'Oval', category: 'bubbles', defaultAnimation: 'pop-in' },
  { id: 'diamond', name: 'Diamond', category: 'bubbles', defaultAnimation: 'pulse' },
  { id: 'hexagon', name: 'Hexagon', category: 'bubbles', defaultAnimation: 'none' },
  { id: 'star-bubble', name: 'Star', category: 'bubbles', defaultAnimation: 'spin' },
  { id: 'heart-bubble', name: 'Heart', category: 'bubbles', defaultAnimation: 'pulse' },
  { id: 'electric', name: 'Electric', category: 'bubbles', defaultAnimation: 'shake' },
  { id: 'wavy', name: 'Wavy', category: 'bubbles', defaultAnimation: 'float' },
  { id: 'spiky', name: 'Spiky', category: 'bubbles', defaultAnimation: 'shake' },
  { id: 'soft', name: 'Soft', category: 'bubbles', defaultAnimation: 'float' },
  { id: 'bold', name: 'Bold', category: 'bubbles', defaultAnimation: 'bounce' },
  { id: 'italic', name: 'Italic', category: 'bubbles', defaultAnimation: 'float' },
  { id: 'scream', name: 'Scream', category: 'bubbles', defaultAnimation: 'shake' },
  { id: 'mutter', name: 'Mutter', category: 'bubbles', defaultAnimation: 'none' },
  { id: 'announce', name: 'Announce', category: 'bubbles', defaultAnimation: 'bounce' },
  { id: 'telepathy', name: 'Telepathy', category: 'bubbles', defaultAnimation: 'pulse' },
  { id: 'robot-speech', name: 'Robot', category: 'bubbles', defaultAnimation: 'none' },
  { id: 'alien-speech', name: 'Alien', category: 'bubbles', defaultAnimation: 'wiggle' },
  { id: 'ghost-speech', name: 'Ghost', category: 'bubbles', defaultAnimation: 'float' },
  { id: 'monster-speech', name: 'Monster', category: 'bubbles', defaultAnimation: 'shake' },
  { id: 'royal-speech', name: 'Royal', category: 'bubbles', defaultAnimation: 'none' },
  { id: 'casual', name: 'Casual', category: 'bubbles', defaultAnimation: 'pop-in' },
  { id: 'formal', name: 'Formal', category: 'bubbles', defaultAnimation: 'none' },
];

export const EFFECTS: Asset[] = [
  { id: 'pow', name: 'POW!', category: 'effects', defaultAnimation: 'pulse' },
  { id: 'zap', name: 'ZAP!', category: 'effects', defaultAnimation: 'shake' },
  { id: 'heart', name: 'Heart', category: 'effects', emoji: '❤️', defaultAnimation: 'pulse' },
  { id: 'lightbulb', name: 'Idea', category: 'effects', emoji: '💡', defaultAnimation: 'pulse' },
  { id: 'music', name: 'Music', category: 'effects', emoji: '🎵', defaultAnimation: 'float' },
  { id: 'sparkles', name: 'Sparkles', category: 'effects', emoji: '✨', defaultAnimation: 'spin' },
  { id: 'boom', name: 'BOOM!', category: 'effects', defaultAnimation: 'shake' },
  { id: 'bang', name: 'BANG!', category: 'effects', defaultAnimation: 'shake' },
  { id: 'wham', name: 'WHAM!', category: 'effects', defaultAnimation: 'shake' },
  { id: 'crash', name: 'CRASH!', category: 'effects', defaultAnimation: 'shake' },
  { id: 'splash', name: 'SPLASH!', category: 'effects', defaultAnimation: 'pulse' },
  { id: 'whoosh', name: 'WHOOSH!', category: 'effects', defaultAnimation: 'float' },
  { id: 'zoom', name: 'ZOOM!', category: 'effects', defaultAnimation: 'shake' },
  { id: 'kaboom', name: 'KABOOM!', category: 'effects', defaultAnimation: 'shake' },
  { id: 'fire', name: 'Fire', category: 'effects', emoji: '🔥', defaultAnimation: 'pulse' },
  { id: 'explosion', name: 'Explosion', category: 'effects', emoji: '💥', defaultAnimation: 'shake' },
  { id: 'star', name: 'Star', category: 'effects', emoji: '⭐', defaultAnimation: 'spin' },
  { id: 'dizzy', name: 'Dizzy', category: 'effects', emoji: '💫', defaultAnimation: 'spin' },
  { id: 'sweat', name: 'Sweat', category: 'effects', emoji: '💧', defaultAnimation: 'bounce' },
  { id: 'tear', name: 'Tear', category: 'effects', emoji: '😢', defaultAnimation: 'bounce' },
  { id: 'anger', name: 'Anger', category: 'effects', emoji: '💢', defaultAnimation: 'shake' },
  { id: 'sleep', name: 'Sleep', category: 'effects', emoji: '💤', defaultAnimation: 'float' },
  { id: 'skull', name: 'Skull', category: 'effects', emoji: '💀', defaultAnimation: 'shake' },
  { id: 'ghost-effect', name: 'Ghost', category: 'effects', emoji: '👻', defaultAnimation: 'float' },
  { id: 'eyes', name: 'Eyes', category: 'effects', emoji: '👀', defaultAnimation: 'wiggle' },
  { id: 'thumbsup', name: 'Thumbs Up', category: 'effects', emoji: '👍', defaultAnimation: 'bounce' },
  { id: 'clap', name: 'Clap', category: 'effects', emoji: '👏', defaultAnimation: 'bounce' },
  { id: 'pray', name: 'Pray', category: 'effects', emoji: '🙏', defaultAnimation: 'float' },
  { id: 'muscle', name: 'Muscle', category: 'effects', emoji: '💪', defaultAnimation: 'bounce' },
  { id: 'rainbow-effect', name: 'Rainbow', category: 'effects', emoji: '🌈', defaultAnimation: 'float' },
  { id: 'sun', name: 'Sun', category: 'effects', emoji: '☀️', defaultAnimation: 'spin' },
  { id: 'moon-effect', name: 'Moon', category: 'effects', emoji: '🌙', defaultAnimation: 'float' },
  { id: 'cloud-effect', name: 'Cloud', category: 'effects', emoji: '☁️', defaultAnimation: 'float' },
  { id: 'lightning', name: 'Lightning', category: 'effects', emoji: '⚡', defaultAnimation: 'shake' },
  { id: 'snowflake', name: 'Snowflake', category: 'effects', emoji: '❄️', defaultAnimation: 'float' },
  { id: 'wind', name: 'Wind', category: 'effects', emoji: '💨', defaultAnimation: 'float' },
  { id: 'tornado', name: 'Tornado', category: 'effects', emoji: '🌪️', defaultAnimation: 'spin' },
  { id: 'wave', name: 'Wave', category: 'effects', emoji: '🌊', defaultAnimation: 'float' },
  { id: 'comet', name: 'Comet', category: 'effects', emoji: '☄️', defaultAnimation: 'float' },
  { id: 'confetti', name: 'Confetti', category: 'effects', emoji: '🎊', defaultAnimation: 'bounce' },
  { id: 'party', name: 'Party', category: 'effects', emoji: '🎉', defaultAnimation: 'bounce' },
  { id: 'fireworks', name: 'Fireworks', category: 'effects', emoji: '🎆', defaultAnimation: 'pulse' },
  { id: 'magic', name: 'Magic', category: 'effects', emoji: '🪄', defaultAnimation: 'spin' },
  { id: 'flower', name: 'Flower', category: 'effects', emoji: '🌸', defaultAnimation: 'float' },
  { id: 'leaf', name: 'Leaf', category: 'effects', emoji: '🍃', defaultAnimation: 'float' },
  { id: 'hundred', name: '100', category: 'effects', emoji: '💯', defaultAnimation: 'bounce' },
  { id: 'checkmark', name: 'Check', category: 'effects', emoji: '✅', defaultAnimation: 'pop-in' },
  { id: 'cross', name: 'Cross', category: 'effects', emoji: '❌', defaultAnimation: 'shake' },
  { id: 'question-effect', name: 'Question', category: 'effects', emoji: '❓', defaultAnimation: 'bounce' },
  { id: 'exclaim-effect', name: 'Exclaim', category: 'effects', emoji: '❗', defaultAnimation: 'shake' },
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
