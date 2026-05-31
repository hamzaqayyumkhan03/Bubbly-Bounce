import { Skin, LevelConfig } from '../types';

export const SKINS_LIST: Skin[] = [
  {
    id: 'bubbly',
    name: 'Bouncy Orange (Default)',
    color: '#FB923C', // Orange 400
    borderColor: '#EA580C', // Orange 600
    eyeColor: '#1E293B',
    cost: 0,
    unlocked: true,
    emoji: '🟠',
    bonus: 'Perfect bounce balance'
  },
  {
    id: 'slimey',
    name: 'Gloop Teal',
    color: '#2DD4BF', // Teal 400
    borderColor: '#0D9488', // Teal 600
    eyeColor: '#1E293B',
    cost: 30,
    unlocked: false,
    emoji: '🟢',
    bonus: 'Super high slip landing resilience'
  },
  {
    id: 'berry',
    name: 'Sweet Berry',
    color: '#F43F5E', // Rose 500
    borderColor: '#BE123C', // Rose 700
    eyeColor: '#FFFFFF',
    cost: 50,
    unlocked: false,
    emoji: '🔴',
    bonus: 'Attracts distant coins slightly (+20% pickup range)'
  },
  {
    id: 'goldy',
    name: 'Cosmic Gold',
    color: '#FBBF24', // Amber 400
    borderColor: '#D97706', // Amber 600
    eyeColor: '#BE123C',
    cost: 100,
    unlocked: false,
    emoji: '🟡',
    bonus: 'Gives double coin points'
  },
  {
    id: 'shadow',
    name: 'Shadow Ninja',
    color: '#475569', // Slate 600
    borderColor: '#1E293B', // Slate 800
    eyeColor: '#F43F5E',
    cost: 150,
    unlocked: false,
    emoji: '⚫',
    bonus: 'Starts with 1 shields'
  },
  {
    id: 'cute-pig',
    name: 'Peachy Piggy',
    color: '#FBCFE8', // Pink 200
    borderColor: '#EC4899', // Pink 500
    eyeColor: '#1E293B',
    cost: 200,
    unlocked: false,
    emoji: '🐖',
    bonus: 'Funny cute look and sounds'
  },
  {
    id: 'sky-dreamer',
    name: 'Sky Dreamer',
    color: '#38BDF8', // Light Blue
    borderColor: '#0284C7',
    eyeColor: '#1E293B',
    cost: 300,
    unlocked: false,
    emoji: '☁️',
    bonus: 'Slightly reduces fall velocity impact'
  },
  {
    id: 'fire-fury',
    name: 'Fire Fury',
    color: '#EF4444', // Red
    borderColor: '#B91C1C',
    eyeColor: '#FDE047',
    cost: 400,
    unlocked: false,
    emoji: '🔥',
    bonus: 'Boost/Double jump goes 15% higher!'
  },
  {
    id: 'alien-bubble',
    name: 'Martie Alien',
    color: '#A3E635', // Lime
    borderColor: '#4D7C0F',
    eyeColor: '#ECEFF1',
    cost: 550,
    unlocked: false,
    emoji: '👽',
    bonus: 'Starts with 2 dynamic shields!'
  },
  {
    id: 'neon-star',
    name: 'Cyber Star',
    color: '#F472B6', // Pink 400
    borderColor: '#C084FC', // Purple 400
    eyeColor: '#FFFFFF',
    cost: 750,
    unlocked: false,
    emoji: '⭐',
    bonus: 'Double coin magnet range and +2 bonus coins per pick!'
  },
  {
    id: 'living-inferno',
    name: 'Living Inferno (Fire)',
    color: '#F97316', // Bright Fire Orange
    borderColor: '#EA580C', 
    eyeColor: '#FACC15', // Yellow glowing eyes
    cost: 300,
    unlocked: false,
    emoji: '🔥✨',
    bonus: 'Always trails real blazing heat and fire embers!'
  },
  {
    id: 'alien-ufo',
    name: 'Cyber Alien UFO',
    color: '#10B981', // Alien cosmic emerald
    borderColor: '#064E3B', 
    eyeColor: '#FACC15', // Neon yellow scanner eyes
    cost: 0, // achievement unlock!
    unlocked: false,
    emoji: '🛸',
    bonus: 'Gravity reduction: High jet propulsion thrusters!'
  }
];

export const LEVELS_LIST: LevelConfig[] = [
  {
    id: 1,
    name: 'Grassy Breezes',
    description: 'A cozy natural hill under warm skies. Perfect to practice your bounces and collect simple coins.',
    title: 'Level 01: Grassy Breezes',
    theme: {
      skyTop: '#7DD3FC', // Sky Blue 300
      skyBottom: '#BAE6FD', // Sky Blue 200
      groundColor: '#10B981' // Emerald 500
    },
    gravity: 0.45,
    targetHeight: 2000,
    platformSpawnRate: 0.1,
    hasWind: false,
    windForce: 0
  },
  {
    id: 2,
    name: 'Bouncy Desert',
    description: 'An expansive warm desert of shifting sands. Platforms move back-and-forth and springboards are introduced!',
    title: 'Level 02: Bouncy Desert',
    theme: {
      skyTop: '#FDBA74', // Orange 300
      skyBottom: '#FFEDD5', // Orange 100
      groundColor: '#D97706' // Amber 600
    },
    gravity: 0.45,
    targetHeight: 2600,
    platformSpawnRate: 0.4,
    hasWind: false,
    windForce: 0
  },
  {
    id: 3,
    name: 'Windy Woodlands',
    description: 'A breezy dense woodland. Powerful gusts of winds blow you sideways while mischievous slimes patrol.',
    title: 'Level 03: Windy Woodlands',
    theme: {
      skyTop: '#A7F3D0', // Emerald 200
      skyBottom: '#FEF3C7', // Amber 100
      groundColor: '#059669' // Emerald 600
    },
    gravity: 0.42,
    targetHeight: 3200,
    platformSpawnRate: 0.5,
    hasWind: true,
    windForce: 0.10
  },
  {
    id: 4,
    name: 'Cosmic Summit',
    description: 'The edge of the stratosphere. The gravity is heavy, platforms are scarce, crumbling clouds fall, and laser traps fire!',
    title: 'Level 04: Cosmic Summit',
    theme: {
      skyTop: '#312E81', // Indigo 900
      skyBottom: '#4F46E5', // Indigo 600
      groundColor: '#4338CA' // Indigo 700
    },
    gravity: 0.55,
    targetHeight: 4000,
    platformSpawnRate: 0.70,
    hasWind: false,
    windForce: 0
  },
  {
    id: 5,
    name: 'Volcanic Caldera',
    description: 'A fiery canyon of bubbling tectonic force. Low platform densities and powerful rising thermals.',
    title: 'Level 05: Volcanic Caldera',
    theme: {
      skyTop: '#1E1B4B', // Dark Violet
      skyBottom: '#991B1B', // Dark Red 850
      groundColor: '#DC2626' // Red 600
    },
    gravity: 0.50,
    targetHeight: 4600,
    platformSpawnRate: 0.72,
    hasWind: true,
    windForce: 0.13
  },
  {
    id: 6,
    name: 'Glacial Heights',
    description: 'An icy peaks landscape. Steps are extremely frosty, slick, and crumbling clouds fall at breakneck speed.',
    title: 'Level 06: Glacial Heights',
    theme: {
      skyTop: '#0891B2', // Cyan 660
      skyBottom: '#ECFDF5', // Emerald 50
      groundColor: '#38BDF8' // Light Blue 400
    },
    gravity: 0.48,
    targetHeight: 5200,
    platformSpawnRate: 0.75,
    hasWind: false,
    windForce: 0
  },
  {
    id: 7,
    name: 'Neon Cyberdome',
    description: 'A futuristic city grid with high-speed magnetic fields. Direction of winds flips constantly with dangerous lasers!',
    title: 'Level 07: Neon Cyberdome',
    theme: {
      skyTop: '#581C87', // Purple 900
      skyBottom: '#F472B6', // Pink 400
      groundColor: '#EC4899' // Pink 500
    },
    gravity: 0.46,
    targetHeight: 5800,
    platformSpawnRate: 0.80,
    hasWind: true,
    windForce: -0.14
  },
  {
    id: 8,
    name: 'Cosmic Singularity',
    description: 'Climb beyond gravity and physical space! Micro-platforms, intense gravitational drag, and roaring cosmic wind storms.',
    title: 'Level 08: Cosmic Singularity',
    theme: {
      skyTop: '#030712', // Black/Gray 950
      skyBottom: '#6B21A8', // Purple 800
      groundColor: '#1F2937' // Gray 800
    },
    gravity: 0.58,
    targetHeight: 6500,
    platformSpawnRate: 0.88,
    hasWind: true,
    windForce: 0.18
  },
  {
    id: 9,
    name: 'Sunset Savanna',
    description: 'Savour a warm picturesque dusk as clouds float through beautiful golden rays. Comforting, steady wind.',
    title: 'Level 09: Sunset Savanna',
    theme: {
      skyTop: '#D97706', // Gold 600
      skyBottom: '#FF7E00', // Deep sunset light
      groundColor: '#F59E0B' // Amber 500
    },
    gravity: 0.44,
    targetHeight: 7200,
    platformSpawnRate: 0.55,
    hasWind: true,
    windForce: 0.08
  },
  {
    id: 10,
    name: 'Ancient Stone Columns',
    description: 'Bouncing over antique columns crumbling in high elevations. Dense slime guards watch every ledge!',
    title: 'Level 10: Ancient Stone Columns',
    theme: {
      skyTop: '#115E59', // Dark Teal
      skyBottom: '#F0FDFA', // Light Teal
      groundColor: '#0F766E'
    },
    gravity: 0.48,
    targetHeight: 7800,
    platformSpawnRate: 0.65,
    hasWind: false,
    windForce: 0
  },
  {
    id: 11,
    name: 'Candy Dreamways',
    description: 'Indulge in a sweet cotton candy clouds paradise. Lower gravity lets you bounce in dreamish ease.',
    title: 'Level 11: Candy Dreamways',
    theme: {
      skyTop: '#DB2777', // Rose Dark
      skyBottom: '#FCE7F3', // Light Pink
      groundColor: '#F472B6'
    },
    gravity: 0.39,
    targetHeight: 8500,
    platformSpawnRate: 0.60,
    hasWind: true,
    windForce: 0.05
  },
  {
    id: 12,
    name: 'Starlight Crystal Deep',
    description: 'A deep space starry night. Heavy, intense gravitational pressure checks your timing to the limits.',
    title: 'Level 12: Starlight Crystal Deep',
    theme: {
      skyTop: '#090D1A', // Space deep blue
      skyBottom: '#1E1B4B', // Violet
      groundColor: '#4338CA'
    },
    gravity: 0.56,
    targetHeight: 9100,
    platformSpawnRate: 0.78,
    hasWind: false,
    windForce: 0
  },
  {
    id: 13,
    name: 'Misty Jade Temple',
    description: 'Serene elevations surrounded by jade mist. Platform density shifts and slight soft wind gusts.',
    title: 'Level 13: Misty Jade Temple',
    theme: {
      skyTop: '#065F46', // Emerald Dark
      skyBottom: '#D1FAE5', // Light mint
      groundColor: '#047857'
    },
    gravity: 0.43,
    targetHeight: 9750,
    platformSpawnRate: 0.60,
    hasWind: true,
    windForce: -0.06
  },
  {
    id: 14,
    name: 'Golden El Dorado',
    description: 'A mystic floating golden garden filled with high density coins and shiny speed springboards.',
    title: 'Level 14: Golden El Dorado',
    theme: {
      skyTop: '#854D0E', // Amber Dark
      skyBottom: '#FEF3C7',
      groundColor: '#EAB308'
    },
    gravity: 0.46,
    targetHeight: 10400,
    platformSpawnRate: 0.50,
    hasWind: false,
    windForce: 0
  },
  {
    id: 15,
    name: 'Thunderous Stratosphere',
    description: 'Climbing during a violent electrical storm storm! Powerful side-gales blow forcefully.',
    title: 'Level 15: Thunderous Stratosphere',
    theme: {
      skyTop: '#1E293B', // Grey slate
      skyBottom: '#475569',
      groundColor: '#334155'
    },
    gravity: 0.47,
    targetHeight: 11000,
    platformSpawnRate: 0.80,
    hasWind: true,
    windForce: -0.20
  },
  {
    id: 16,
    name: 'Ethereal Cyber Space',
    description: 'Luminous vectors of cyber networks floating in empty infinity. Fast sliding platforms.',
    title: 'Level 16: Ethereal Cyber Space',
    theme: {
      skyTop: '#4C1D95', // Deep purple
      skyBottom: '#F472B6',
      groundColor: '#C084FC'
    },
    gravity: 0.45,
    targetHeight: 11600,
    platformSpawnRate: 0.72,
    hasWind: false,
    windForce: 0
  },
  {
    id: 17,
    name: 'Magma Tectonic Forge',
    description: 'Dreadful elevations above the planetary molten core. Constant volcanic ash blocks out the skies.',
    title: 'Level 17: Magma Tectonic Forge',
    theme: {
      skyTop: '#0F0505',
      skyBottom: '#7F1D1D',
      groundColor: '#EA580C'
    },
    gravity: 0.49,
    targetHeight: 12200,
    platformSpawnRate: 0.75,
    hasWind: true,
    windForce: 0.12
  },
  {
    id: 18,
    name: 'Chrono Quartz Tower',
    description: 'Scale the highest gear platforms of a grand floating timekeeper. Gravity feels elastic.',
    title: 'Level 18: Chrono Quartz Tower',
    theme: {
      skyTop: '#78350F', // Amber-Bronze
      skyBottom: '#FEF3C7',
      groundColor: '#B45309'
    },
    gravity: 0.44,
    targetHeight: 12900,
    platformSpawnRate: 0.70,
    hasWind: false,
    windForce: 0
  },
  {
    id: 19,
    name: 'Deep Galactic Station',
    description: 'A station orbitting empty alien gravity zones. Low pull allows high jumping momentum.',
    title: 'Level 19: Deep Galactic Station',
    theme: {
      skyTop: '#020617', // Near void pitch black
      skyBottom: '#1E3A8A', // Dark blue
      groundColor: '#0F172A'
    },
    gravity: 0.40,
    targetHeight: 13800,
    platformSpawnRate: 0.80,
    hasWind: true,
    windForce: 0.15
  },
  {
    id: 20,
    name: 'Heavenly Zenith Peak',
    description: 'The absolute final climb. Pristine light, minimal clouds, crumbling platforms and cosmic winds.',
    title: 'Level 20: Heavenly Zenith Peak',
    theme: {
      skyTop: '#1E1B4B', // Royal Indigo
      skyBottom: '#F1F5F9', // Crisp arctic air
      groundColor: '#F59E0B'
    },
    gravity: 0.52,
    targetHeight: 15000,
    platformSpawnRate: 0.90,
    hasWind: true,
    windForce: -0.16
  },
  {
    id: 21,
    name: 'Rodeo Wild Ride (Bonus)',
    description: 'Yee-haw! Ride a super-charged wild stallion on golden cloud layers while dodging rapid falling meteorites, lasers, and slimes!',
    title: 'Level 21: Rodeo Wild Ride (Bonus)',
    theme: {
      skyTop: '#B45309', // Dark Amber
      skyBottom: '#FDE68A', // Light Amber 200
      groundColor: '#F59E0B' // Golden amber ground
    },
    gravity: 0.38,
    targetHeight: 5000,
    platformSpawnRate: 0.60,
    hasWind: false,
    windForce: 0,
    isHorseBonus: true
  },
  {
    id: 22,
    name: 'Sky Flight Strike (Bonus)',
    description: 'Fly a high-tech custom jetplane through a meteor storm! Tap/Press W/S/A/D to steer, shoots automatic plasma bullets to destroy slimes & bees!',
    title: 'Level 22: Sky Flight Strike (Bonus)',
    theme: {
      skyTop: '#0F172A', // Deep space dark slate
      skyBottom: '#1E293B',
      groundColor: '#334155'
    },
    gravity: 0,
    targetHeight: 6000,
    platformSpawnRate: 0,
    hasWind: false,
    windForce: 0,
    isPlaneBonus: true
  },
  {
    id: 23,
    name: 'Frosty Blizzard (Special)',
    description: 'Climb a high-altitude peak during a raging snowstorm! Heavy gales blow randomly side to side, ice platforms are slippery, and ambient snow filters down.',
    title: 'Level 23: Frosty Blizzard (Special)',
    theme: {
      skyTop: '#94A3B8',
      skyBottom: '#E2E8F0',
      groundColor: '#0284C7'
    },
    gravity: 0.44,
    targetHeight: 5000,
    platformSpawnRate: 0.65,
    hasWind: true,
    windForce: 0.18,
    isSnowBonus: true
  },
  {
    id: 24,
    name: 'Volcanic Eruption (Special)',
    description: 'IMMINENT DANGER! The volcano has erupted! Boiling hot magma climbs rapidly from the bottom of the screen. Scale the platforms instantly to survive!',
    title: 'Level 24: Volcanic Eruption (Special)',
    theme: {
      skyTop: '#0F0505',
      skyBottom: '#7F1D1D',
      groundColor: '#F97316'
    },
    gravity: 0.46,
    targetHeight: 5500,
    platformSpawnRate: 0.70,
    hasWind: false,
    windForce: 0,
    isVolcanoBonus: true
  },
  {
    id: 25,
    name: 'Aqua Hover Rush (Special)',
    description: 'Surf on a high-speed water wave hoverboard! Flowing rapidly from the right. Jump over incoming aquatic obstacles and collect wave coins!',
    title: 'Level 25: Aqua Hover Rush (Special)',
    theme: {
      skyTop: '#0EA5E9', // Light Blue
      skyBottom: '#38BDF8', // Lighter Blue
      groundColor: '#0284C7' // Deeper Blue
    },
    gravity: 0.40,
    targetHeight: 5000,
    platformSpawnRate: 0, // Handled automatically since it's a runner level
    hasWind: false,
    windForce: 0,
    isWaterSurfBonus: true
  },
  {
    id: 26,
    name: 'Haunted Mansion Escape',
    description: 'A glowing dark horror escape! Keep climbing to evade the spooky ghosts that float towards you. Shoot them before they reach you!',
    title: 'Level 26: Haunted Mansion (Special)',
    theme: {
      skyTop: '#171717', // Dark Gray/Black
      skyBottom: '#451A03', // Deep Dark Brown/Red
      groundColor: '#1F2937' // Slate Gray
    },
    gravity: 0.45,
    targetHeight: 6000,
    platformSpawnRate: 200,
    hasWind: false,
    windForce: 0,
    isHorrorBonus: true
  }
];

export const PETS_LIST = [
  {
    id: 'none',
    name: 'No Active Companion',
    emoji: '🚫',
    color: '#94A3B8',
    borderColor: '#475569',
    cost: 0,
    unlocked: true,
    bonus: 'Solitary climber style'
  },
  {
    id: 'chippy',
    name: 'Chippy Pip (Puppy)',
    emoji: '🐶',
    color: '#D97706', // Brown Amber
    borderColor: '#78350F',
    cost: 50,
    unlocked: false,
    bonus: 'Finds +1 coin bonus on standard cloud landings!'
  },
  {
    id: 'mochi',
    name: 'Mochi (Kitten)',
    emoji: '🐱',
    color: '#F9A8D4', // Pink
    borderColor: '#DB2777',
    cost: 90,
    unlocked: false,
    bonus: 'Passive agility cushions falls (-6% descent speed)'
  },
  {
    id: 'smoky',
    name: 'Smoky (Baby Dragon)',
    emoji: '🐉',
    color: '#10B981', // Emerald
    borderColor: '#064E3B',
    cost: 250,
    unlocked: false,
    bonus: 'Soothes path: Auto-burns random slimes on screen!'
  },
  {
    id: 'drone',
    name: 'Quantum Drone',
    emoji: '🛸',
    color: '#06B6D4', // Cyan
    borderColor: '#0891B2',
    cost: 400,
    unlocked: false,
    bonus: 'Empowers magnet force range (+40% wider reach)'
  },
  {
    id: 'phoenix',
    name: 'Solar Phoenix',
    emoji: '🦅',
    color: '#EF4444', // Red
    borderColor: '#991B1B',
    cost: 700,
    unlocked: false,
    bonus: 'Rebirth aura: Adds +1 extra dynamic shield buffer on start'
  }
];
