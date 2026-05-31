export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  height: number;
  width: number;
  grounded: boolean;
  score: number;
  coins: number;
  squashX: number;
  squashY: number;
  rotation: number;
  skinId: string;
  isInvulnerable: boolean;
  invulnerabilityTimer: number;
  faceDirection: 1 | -1; // 1 = right, -1 = left
  hasDoubleJump: boolean;
}

export type PlatformType = 'normal' | 'moving' | 'bouncy' | 'cloud' | 'ice' | 'goal' | 'wave' | 'standard';

export interface Platform {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type: PlatformType;
  // Moving platforms property
  vx?: number;
  rangeX?: [number, number];
  // Breakable cloud state
  broken?: boolean;
  breakTimer?: number;
  hasBounced?: boolean;
}

export interface Coin {
  id: string;
  x: number;
  y: number;
  radius: number;
  collected: boolean;
  value: number;
  hoverOffset: number;
}

export interface LifeItem {
  id: string;
  x: number;
  y: number;
  radius: number;
  collected: boolean;
  hoverOffset: number;
}

export type ObstacleType = 'spike' | 'patrol-slime' | 'moving-bee' | 'laser' | 'falling-rock' | 'ghost';

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type: ObstacleType;
  vx?: number;
  vy?: number;
  rangeX?: [number, number];
  offsetY?: number;
  animFrame?: number;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface Skin {
  id: string;
  name: string;
  color: string;
  borderColor: string;
  eyeColor: string;
  cost: number;
  unlocked: boolean;
  emoji: string;
  bonus?: string;
}

export interface Pet {
  id: string;
  name: string;
  emoji: string;
  color: string;
  borderColor: string;
  cost: number;
  unlocked: boolean;
  bonus: string;
}

export interface LevelConfig {
  id: number;
  name: string;
  description: string;
  title: string;
  theme: {
    skyTop: string;
    skyBottom: string;
    groundColor: string;
  };
  gravity: number;
  targetHeight: number; // Height to reach to finish level
  platformSpawnRate: number; // spawns more/fewer moving platforms
  hasWind: boolean;
  windForce: number;
  isHorseBonus?: boolean;
  isPlaneBonus?: boolean;
  isSnowBonus?: boolean;
  isVolcanoBonus?: boolean;
  isWaterSurfBonus?: boolean;
  isHorrorBonus?: boolean;
}

export interface Bullet {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}
