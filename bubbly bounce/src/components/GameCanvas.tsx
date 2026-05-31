import React, { useRef, useEffect, useState } from 'react';
import { Player, Platform, PlatformType, Coin, LifeItem, Obstacle, ObstacleType, Particle, Skin, LevelConfig, Bullet, Pet } from '../types';
import {
  playJumpSound,
  playCoinSound,
  playHitSound,
  playFallSound,
  playLevelUpSound,
  playSpringSound,
  playCloudBreakSound
} from '../utils/audio';

// Constants
const CANVAS_WIDTH = 1024;
const CANVAS_HEIGHT = 768;

interface GameCanvasProps {
  currentLevel: LevelConfig;
  selectedSkin: Skin;
  selectedPet?: Pet;
  isMuted: boolean;
  onCoinsCollected: (amount: number) => void;
  onScoreUpdate: (score: number) => void;
  onLevelComplete: (coinsCollected: number) => void;
  onGameOver: (finalScore: number) => void;
  isPlaying: boolean;
  hasShieldUpgrade: boolean;
  scoreMultiplier: number;
  playerNumber?: 1 | 2;
  randomSeed?: number;
  onQuit?: () => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  currentLevel,
  selectedSkin,
  selectedPet,
  isMuted,
  onCoinsCollected,
  onScoreUpdate,
  onLevelComplete,
  onGameOver,
  isPlaying,
  hasShieldUpgrade,
  scoreMultiplier,
  playerNumber,
  randomSeed,
  onQuit
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Joystick state control blocks
  const joystickRef = useRef<{ startX: number; startY: number } | null>(null);
  const [joystickActive, setJoystickActive] = useState(false);
  const [joystickPos, setJoystickPos] = useState({ x: 0, y: 0 });

  // Keep references of variables accessed in the game loop to avoid React stale closures
  const stateRef = useRef({
    seed: 0,
    player: null as Player | null,
    platforms: [] as Platform[],
    coins: [] as Coin[],
    lifeItems: [] as LifeItem[],
    obstacles: [] as Obstacle[],
    particles: [] as Particle[],
    cameraY: 0,
    maxReachedHeight: 0,
    highPointClimbed: 0,
    keys: {
      left: false,
      right: false,
      space: false,
      up: false,
      down: false
    },
    tiltX: 0,
    bullets: [] as Bullet[],
    lastFiredTime: 0,
    pointerDown: false,
    pointerX: 400,
    pointerY: 450,
    joystickValueX: 0,
    joystickValueY: 0,
    lastTime: 0,
    levelProgress: 0,
    shieldCount: hasShieldUpgrade ? 1 : 0,
    shakeDuration: 0,
    gameEnded: false,
    goalSpawned: false,
    goalHeightOffset: 0, // platform altitude is independent of screen pixels
    levelGoalTriggered: false,
    fallingCooldown: 0,
    lives: 3,
    runCoins: 0,
    lavaHeight: 700,
    snowflakes: [] as { x: number; y: number; r: number; vx: number; vy: number }[],
    snowstormTimer: 0,
    petEndingActive: false,
    petEndingTimer: 0,
    pet: {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      bounceY: 0,
      bounceTimer: 0,
      prevPlayerGrounded: true,
      lastFireTime: 0
    }
  });

  // Track state for HUD inside React
  const [hudLives, setHudLives] = useState(3);
  const [hudCoins, setHudCoins] = useState(0);
  const [hudScore, setHudScore] = useState(0);
  const [hudProgress, setHudProgress] = useState(0);
  const [hudShields, setHudShields] = useState(hasShieldUpgrade ? 1 : 0);
  const [CANVAS_WIDTH, setCanvasWidth] = useState(1024);
  const [scaleX, setScaleX] = useState(1);
  const [scaleY, setScaleY] = useState(1);
  const [isTipOpen, setIsTipOpen] = useState(() => {
    return localStorage.getItem('sunny_jump_seen_double_jump_tip_v3') !== 'true';
  });

  // Sync state modifications from props
  useEffect(() => {
    stateRef.current.shieldCount = hasShieldUpgrade ? 1 : 0;
    setHudShields(hasShieldUpgrade ? 1 : 0);
  }, [hasShieldUpgrade]);

  // Handle Resize of the container to scale canvas edge-to-edge in horizontal mode and proportionally in vertical mode
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        // Measure horizontal available space based on actual container element bounding box
        const rect = containerRef.current.getBoundingClientRect();
        const containerWidth = rect.width || window.innerWidth;
        // Measure vertical available space based on mode
        const availableHeight = playerNumber ? 520 : window.innerHeight;

        const isLandscape = containerWidth > availableHeight;

        let newCanvasWidth = 1024;
        let finalScale = 1;

        if (isLandscape && !playerNumber) {
          // Calculate dynamic canvas width based on the screen's aspect ratio so it spans edge-to-edge without stretch
          const aspectRatio = containerWidth / availableHeight;
          newCanvasWidth = Math.max(1024, Math.round(CANVAS_HEIGHT * aspectRatio));
          // Scale is simply heightRatio because height fits the screen exactly
          finalScale = availableHeight / CANVAS_HEIGHT;
        } else {
          // Vertical/portrait mode: standard 1024x768 aspect ratio
          newCanvasWidth = 1024;
          const widthRatio = containerWidth / 1024;
          const heightRatio = availableHeight / 768;
          const minScale = Math.min(widthRatio, heightRatio, 1);
          finalScale = Math.max(0.35, minScale);
        }

        setCanvasWidth(newCanvasWidth);
        setScaleX(finalScale);
        setScaleY(finalScale);
      }
    };

    const observer = new ResizeObserver(() => {
      handleResize();
    });

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    handleResize();

    window.addEventListener('resize', handleResize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Set up Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isPlaying) return;

      const isP1 = playerNumber === 1;
      const isP2 = playerNumber === 2;
      const isSolo = !playerNumber;

      if (isSolo) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          stateRef.current.keys.left = true;
        }
        if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          stateRef.current.keys.right = true;
        }
        if (e.code === 'Space') {
          stateRef.current.keys.space = true;
        }
        if (e.code === 'ArrowUp' || e.code === 'KeyW') {
          stateRef.current.keys.up = true;
        }
        if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          stateRef.current.keys.down = true;
        }
      } else if (isP1) {
        if (e.code === 'KeyA') {
          stateRef.current.keys.left = true;
        }
        if (e.code === 'KeyD') {
          stateRef.current.keys.right = true;
        }
        if (e.code === 'Space' || e.code === 'KeyW') {
          stateRef.current.keys.space = true;
          stateRef.current.keys.up = true;
        }
        if (e.code === 'KeyS') {
          stateRef.current.keys.down = true;
        }
      } else if (isP2) {
        if (e.code === 'ArrowLeft') {
          stateRef.current.keys.left = true;
        }
        if (e.code === 'ArrowRight') {
          stateRef.current.keys.right = true;
        }
        if (e.code === 'ArrowUp') {
          stateRef.current.keys.space = true;
          stateRef.current.keys.up = true;
        }
        if (e.code === 'ArrowDown') {
          stateRef.current.keys.down = true;
        }
      }

      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault(); // Stop page scrolling
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const isP1 = playerNumber === 1;
      const isP2 = playerNumber === 2;
      const isSolo = !playerNumber;

      if (isSolo) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          stateRef.current.keys.left = false;
        }
        if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          stateRef.current.keys.right = false;
        }
        if (e.code === 'Space') {
          stateRef.current.keys.space = false;
        }
        if (e.code === 'ArrowUp' || e.code === 'KeyW') {
          stateRef.current.keys.up = false;
        }
        if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          stateRef.current.keys.down = false;
        }
      } else if (isP1) {
        if (e.code === 'KeyA') {
          stateRef.current.keys.left = false;
        }
        if (e.code === 'KeyD') {
          stateRef.current.keys.right = false;
        }
        if (e.code === 'Space' || e.code === 'KeyW') {
          stateRef.current.keys.space = false;
          stateRef.current.keys.up = false;
        }
        if (e.code === 'KeyS') {
          stateRef.current.keys.down = false;
        }
      } else if (isP2) {
        if (e.code === 'ArrowLeft') {
          stateRef.current.keys.left = false;
        }
        if (e.code === 'ArrowRight') {
          stateRef.current.keys.right = false;
        }
        if (e.code === 'ArrowUp') {
          stateRef.current.keys.space = false;
          stateRef.current.keys.up = false;
        }
        if (e.code === 'ArrowDown') {
          stateRef.current.keys.down = false;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const canvas = canvasRef.current;
    
    const getCanvasCoords = (e: MouseEvent | TouchEvent) => {
      if (!canvas) return { x: 400, y: 450 };
      const rect = canvas.getBoundingClientRect();
      let clientX = 0;
      let clientY = 0;
      if (window.TouchEvent && e instanceof TouchEvent) {
        if (e.touches.length === 0) return null;
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else {
        const mouseEvent = e as MouseEvent;
        clientX = mouseEvent.clientX;
        clientY = mouseEvent.clientY;
      }
      
      // Calculate coordinates relative to canvas internal coordinates (800x900)
      const x = ((clientX - rect.left) / rect.width) * CANVAS_WIDTH;
      const y = ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT;
      return { x, y };
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (!isPlaying) return;
      stateRef.current.pointerDown = true;
      const coords = getCanvasCoords(e);
      if (coords) {
        stateRef.current.pointerX = coords.x;
        stateRef.current.pointerY = coords.y;
      }
    };

    const handlePointerMove = (e: MouseEvent | TouchEvent) => {
      if (!isPlaying || !stateRef.current.pointerDown) return;
      const coords = getCanvasCoords(e);
      if (coords) {
        stateRef.current.pointerX = coords.x;
        stateRef.current.pointerY = coords.y;
      }
    };

    const handlePointerUp = () => {
      stateRef.current.pointerDown = false;
    };

    const handleDeviceOrientation = (e: DeviceOrientationEvent) => {
      // Gamma is the left-to-right tilt in degrees, where right is positive
      if (e.gamma !== null) {
        stateRef.current.tiltX = e.gamma;
      }
    };

    if (canvas) {
      canvas.addEventListener('mousedown', handlePointerDown);
      canvas.addEventListener('mousemove', handlePointerMove);
      window.addEventListener('mouseup', handlePointerUp);
      
      canvas.addEventListener('touchstart', handlePointerDown, { passive: true });
      canvas.addEventListener('touchmove', handlePointerMove, { passive: true });
      window.addEventListener('touchend', handlePointerUp);
      
      window.addEventListener('deviceorientation', handleDeviceOrientation);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
      
      if (canvas) {
        canvas.removeEventListener('mousedown', handlePointerDown);
        canvas.removeEventListener('mousemove', handlePointerMove);
        window.removeEventListener('mouseup', handlePointerUp);
        
        canvas.removeEventListener('touchstart', handlePointerDown);
        canvas.removeEventListener('touchmove', handlePointerMove);
        window.removeEventListener('touchend', handlePointerUp);
      }
    };
  }, [isPlaying, CANVAS_WIDTH]);

  // Helper: Trigger visual dust puffs
  const createJumpDust = (x: number, y: number, color = 'rgba(255, 255, 255, 0.7)', count = 12) => {
    for (let i = 0; i < count; i++) {
      stateRef.current.particles.push({
        id: Math.random().toString(),
        x,
        y: y + 2,
        vx: (Math.random() - 0.5) * 5,
        vy: -Math.random() * 2 - 0.5,
        radius: Math.random() * 5 + 3,
        color,
        alpha: 0.8,
        life: 0,
        maxLife: Math.random() * 20 + 20
      });
    }
  };

  // Helper: Trigger golden star explosions
  const createCoinBurst = (x: number, y: number, color = '#FBBF24') => {
    for (let i = 0; i < 15; i++) {
      stateRef.current.particles.push({
        id: Math.random().toString(),
        x,
        y,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8 - 2,
        radius: Math.random() * 4 + 2,
        color,
        alpha: 1,
        life: 0,
        maxLife: Math.random() * 30 + 15,
        gravity: 0.15
      });
    }
  };

  const triggerGameOver = () => {
    const player = stateRef.current.player;
    if (!player) return;

    stateRef.current.lives = 0;
    setHudLives(0);
    stateRef.current.gameEnded = true;

    // Check if player has an active acquired pet
    if (selectedPet && selectedPet.id !== 'none') {
      // Start the animated petting scene!
      stateRef.current.petEndingActive = true;
      stateRef.current.petEndingTimer = 0;

      // Position player gently near the bottom ground if they are too low or fell off limits
      if (player.y > CANVAS_HEIGHT - 40) {
        player.x = CANVAS_WIDTH / 2;
        player.y = CANVAS_HEIGHT - 120;
        player.vy = 0;
        player.vx = 0;
      }
      player.rotation = Math.PI / 2; // Lie down sideways!

      // Play fall/hit sound
      playFallSound();
    } else {
      // No pet - trigger standard game over immediately
      setTimeout(() => {
        onGameOver(Math.floor(player.score));
      }, 800);
    }
  };

  const updatePetEnding = (dt: number) => {
    stateRef.current.petEndingTimer += dt;
    const player = stateRef.current.player;
    const pet = stateRef.current.pet;
    const particles = stateRef.current.particles;
    if (!player || !pet) return;

    // Bring player to floor
    player.vx = 0;
    if (player.y < CANVAS_HEIGHT - 90) {
      player.vy += 0.45 * dt;
      player.y += player.vy * dt;
    } else {
      player.y = CANVAS_HEIGHT - 100;
      player.vy = 0;
    }
    // Force lie down sideways
    player.rotation = Math.PI / 2;

    // Pet action behavior! Let it rush to the player
    // Target position of pet is next to player's face
    const targetX = player.x + 30;
    const targetY = player.y - 15;

    pet.x += (targetX - pet.x) * 0.12 * dt;
    pet.y += (targetY - pet.y) * 0.12 * dt;

    // Make the pet hop/bob restlessly like it's trying to wake the player up or lick them
    pet.bounceTimer = 10;
    // Add custom jump/hop offset
    pet.y += Math.sin(stateRef.current.petEndingTimer * 0.2) * 2.5;

    // Spawn heart, tear, and spark particles!
    if (Math.random() < 0.22 * dt) {
      // Tears!
      particles.push({
        id: `ending_tear_${Date.now()}_${Math.random()}`,
        x: pet.x - 4,
        y: pet.y,
        vx: -1.5 - Math.random() * 2,
        vy: -2 - Math.random() * 2,
        radius: 3,
        color: '#38BDF8',
        alpha: 1,
        life: 0,
        maxLife: 35,
        gravity: 0.15
      });
    }

    if (Math.random() < 0.14 * dt) {
      // Hearts showing affection/comfort
      particles.push({
        id: `ending_heart_${Date.now()}_${Math.random()}`,
        x: pet.x + (Math.random() - 0.5) * 15,
        y: pet.y - 12,
        vx: (Math.random() - 0.5) * 2,
        vy: -2 - Math.random() * 2,
        radius: 4.5,
        color: '#F472B6', // Cozy soft pink
        alpha: 1,
        life: 0,
        maxLife: 45,
        gravity: -0.04
      });
    }

    // Update ending particles
    particles.forEach(p => {
      if (p.gravity) p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life += dt;
    });
    stateRef.current.particles = particles.filter(p => p.life < p.maxLife);

    // After 220 ticks (approx 3.5 seconds), finalize game over
    if (stateRef.current.petEndingTimer >= 220) {
      stateRef.current.petEndingActive = false;
      onGameOver(Math.round(player.score));
    }
  };

  const getSeededRandom = () => {
    const x = Math.sin(stateRef.current.seed++) * 10000;
    return x - Math.floor(x);
  };

  // Initialize Game World
  const initGame = () => {
    stateRef.current.seed = randomSeed || Math.floor(Math.random() * 99999) + 1;
    stateRef.current.cameraY = 0;
    stateRef.current.maxReachedHeight = 0;
    stateRef.current.highPointClimbed = 0;
    stateRef.current.gameEnded = false;
    stateRef.current.petEndingActive = false;
    stateRef.current.petEndingTimer = 0;
    stateRef.current.goalSpawned = false;
    stateRef.current.levelGoalTriggered = false;
    stateRef.current.fallingCooldown = 0;
    stateRef.current.lives = 3;
    stateRef.current.runCoins = 0;
    stateRef.current.lifeItems = [];
    stateRef.current.bullets = [];
    stateRef.current.lavaHeight = CANVAS_HEIGHT + 100;
    stateRef.current.snowflakes = Array.from({ length: 90 }, () => ({
      x: getSeededRandom() * CANVAS_WIDTH,
      y: getSeededRandom() * CANVAS_HEIGHT,
      r: getSeededRandom() * 3.2 + 1.2,
      vx: (getSeededRandom() - 0.5) * 1.5,
      vy: getSeededRandom() * 1.8 + 0.8
    }));
    stateRef.current.snowstormTimer = 0;

    // Reset stats
    setHudLives(3);
    setHudCoins(0);
    setHudScore(0);
    setHudProgress(0);

    // Initialize shields count with dynamic skin passives
    let baseShields = hasShieldUpgrade ? 1 : 0;
    if (selectedSkin.id === 'shadow') {
      baseShields = Math.max(baseShields, 1);
    } else if (selectedSkin.id === 'alien-bubble') {
      baseShields = Math.max(baseShields, 2);
    } else if (selectedSkin.id === 'alien-ufo') {
      baseShields = Math.max(baseShields, 1);
    }
    // Solar Phoenix pet grants +1 shield at level start!
    if (selectedPet && selectedPet.id === 'phoenix') {
      baseShields += 1;
    }
    stateRef.current.shieldCount = baseShields;
    setHudShields(baseShields);

    // Initial pet state centering
    stateRef.current.pet = {
      x: CANVAS_WIDTH / 2 - 40,
      y: CANVAS_HEIGHT - 120,
      vx: 0,
      vy: 0,
      bounceY: 0,
      bounceTimer: 0,
      prevPlayerGrounded: true,
      lastFireTime: 0
    };

    // Initial character state centering
    stateRef.current.player = {
      x: currentLevel.isWaterSurfBonus ? CANVAS_WIDTH - 150 : CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 120,
      vx: 0,
      vy: 0,
      radius: 20,
      width: 44,
      height: 48,
      grounded: false,
      score: 0,
      coins: 0,
      squashX: 1,
      squashY: 1,
      rotation: 0,
      skinId: selectedSkin.id,
      isInvulnerable: false,
      invulnerabilityTimer: 0,
      faceDirection: 1,
      hasDoubleJump: true
    };

    // Set level progress
    stateRef.current.levelProgress = 0;

    // Generate initial platforms
    const initialPlatforms: Platform[] = [
      // Solid base bottom platform
      { id: 'base', x: currentLevel.isWaterSurfBonus ? -100 : Math.round((CANVAS_WIDTH - 624) / 2), y: CANVAS_HEIGHT - 60, width: currentLevel.isWaterSurfBonus ? CANVAS_WIDTH + 500 : 624, height: 35, type: currentLevel.isWaterSurfBonus ? 'wave' : 'normal' }
    ];

    if (!currentLevel.isPlaneBonus && !currentLevel.isWaterSurfBonus) {
      // Procedural distribution of first climbing steps
      let currentY = CANVAS_HEIGHT - 180;
      let index = 0;

      while (currentY > -600) {
        const typeRand = getSeededRandom();
        let type: 'normal' | 'moving' | 'bouncy' | 'cloud' | 'ice' = 'normal';

        if (index > 1) { // Only introduce complex platforms higher up
          if (typeRand < 0.28 && currentLevel.id >= 2) {
            type = 'moving';
          } else if (typeRand < 0.42 && currentLevel.id >= 2) {
            type = 'bouncy';
          } else if (typeRand < 0.55 && currentLevel.id >= 3) {
            type = 'cloud';
          } else if (typeRand < 0.65 && currentLevel.id >= 4) {
            type = 'ice';
          }
        }

        const width = type === 'cloud' ? 100 : getSeededRandom() * 40 + 120;
        const x = getSeededRandom() * (CANVAS_WIDTH - width - 100) + 50;

        const plat: Platform = {
          id: `plat_${playerNumber || 'solo'}_${index}`,
          x,
          y: currentY,
          width,
          height: 18,
          type
        };

        // Handle properties for sliding moving platforms
        if (type === 'moving') {
          const moveSpeed = (0.5 + getSeededRandom() * 1.5) * (1 + currentLevel.id * 0.2);
          plat.vx = getSeededRandom() > 0.5 ? moveSpeed : -moveSpeed;
          plat.rangeX = [30, CANVAS_WIDTH - width - 30];
        }

        initialPlatforms.push(plat);
        currentY -= (getSeededRandom() * 40 + 105); // jumpable gaps
        index++;
      }
    }

    stateRef.current.platforms = initialPlatforms;
    stateRef.current.coins = [];
    stateRef.current.obstacles = [];
    stateRef.current.particles = [];

    // Spawn accessories on these platforms (coins & patrols) unless it's the flight bonus or water surf where things spawn dynamically
    if (!currentLevel.isPlaneBonus && !currentLevel.isWaterSurfBonus) {
      populateDecorations(initialPlatforms);
    }

    // Initial subtle jump puff
    createJumpDust(CANVAS_WIDTH / 2, CANVAS_HEIGHT - 60, '#10B981', 15);
  };

  const populateDecorations = (newPlats: Platform[]) => {
    newPlats.forEach(plat => {
      // Avoid base platform having traps right where we spawn
      if (plat.id === 'base') return;

      const rand = getSeededRandom();

      // Coin placement
      if (rand < 0.45) {
        stateRef.current.coins.push({
          id: `coin_${plat.id}`,
          x: plat.x + plat.width / 2,
          y: plat.y - 35,
          radius: 11,
          collected: false,
          value: selectedSkin.id === 'goldy' ? 2 : 1,
          hoverOffset: getSeededRandom() * Math.PI
        });
      }
      // Obstacle/Slime placement (different types scaled by level)
      else if (rand < 0.65) {
        // No enemies or traps in Level 1. Super relaxing cozy tutorial!
        if (currentLevel.id === 1) return;

        let oType: ObstacleType = currentLevel.id === 2 ? 'patrol-slime' : (getSeededRandom() > 0.6 ? 'spike' : 'patrol-slime');
        
        if (currentLevel.isHorrorBonus) {
          oType = 'ghost'; // Ghosts overrule everything in horror mode!
        }

        const isSpike = oType === 'spike';
        const isGhost = oType === 'ghost';

        const obs: Obstacle = {
          id: `obs_${plat.id}`,
          x: plat.x + getSeededRandom() * (plat.width - 40) + 10,
          y: plat.y - (isSpike ? 20 : 30),
          width: isSpike ? 30 : (isGhost ? 40 : 34),
          height: isSpike ? 20 : (isGhost ? 40 : 25),
          type: oType
        };

        if (oType === 'patrol-slime' && plat.type === 'normal') {
          // Patrol within platform bounds
          obs.vx = getSeededRandom() > 0.5 ? 0.8 : -0.8;
          obs.rangeX = [plat.x + 5, plat.x + plat.width - 35];
        } else if (isGhost) {
          // Ghosts start with random slight movement and hover
          obs.vx = (getSeededRandom() - 0.5) * 1.5;
          obs.vy = (getSeededRandom() - 0.5) * 1.5;
          obs.animFrame = getSeededRandom() * Math.PI * 2; // Initial float offset
        }

        stateRef.current.obstacles.push(obs);
      }
      // Spawning of extra life items (hearts) with custom 8% chance
      else if (rand >= 0.65 && rand < 0.73) {
        stateRef.current.lifeItems.push({
          id: `life_${plat.id}`,
          x: plat.x + plat.width / 2,
          y: plat.y - 35,
          radius: 12,
          collected: false,
          hoverOffset: getSeededRandom() * Math.PI
        });
      }
    });
  };

  // Re-run setup whenever active status or level changes, or the canvas width is measured/resized
  useEffect(() => {
    if (isPlaying) {
      initGame();
    }
  }, [isPlaying, currentLevel.id, selectedSkin.id, CANVAS_WIDTH]);

  // Main game loop (delta-time powered physics)
  useEffect(() => {
    let animationId: number;

    const gameLoop = (timestamp: number) => {
      if (!isPlaying || isTipOpen) {
        animationId = requestAnimationFrame(gameLoop);
        return;
      }

      if (stateRef.current.lastTime === 0) {
        stateRef.current.lastTime = timestamp;
      }

      // Cap delta time to handle browser tab switching cleanly
      const elapsed = Math.min((timestamp - stateRef.current.lastTime) / 16.666, 3);
      stateRef.current.lastTime = timestamp;

      update(elapsed);
      draw();

      animationId = requestAnimationFrame(gameLoop);
    };

    animationId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [isPlaying, isTipOpen, currentLevel, selectedSkin, CANVAS_WIDTH]);

  // Procedural Infinite / Goal generator
  const generateWorldSlice = () => {
    if (currentLevel.isPlaneBonus) {
      const currentHeightClimbed = stateRef.current.highPointClimbed;

      // Are we close to the target height, but haven't spawned the goal yet?
      if (currentHeightClimbed >= currentLevel.targetHeight && !stateRef.current.goalSpawned) {
        // Goal Platform! Golden, massive, and cozy
        const goalPlat: Platform = {
          id: 'level-goal-temple',
          x: CANVAS_WIDTH / 2 - 250,
          y: -120, // Spawn just above the screen so it scrolls down gracefully!
          width: 500,
          height: 48,
          type: 'normal'
        };
        stateRef.current.platforms.push(goalPlat);
        stateRef.current.goalHeightOffset = -120;
        stateRef.current.goalSpawned = true;
      } else if (!stateRef.current.goalSpawned) {
        const dt = 1.0; // standard factor
        
        // Spawn floating gold coins
        if (getSeededRandom() < 0.05) {
          stateRef.current.coins.push({
            id: `coin_flight_${playerNumber || 'solo'}_${getSeededRandom()}`,
            x: getSeededRandom() * (CANVAS_WIDTH - 80) + 40,
            y: -150,
            radius: 12,
            collected: false,
            value: 1,
            hoverOffset: getSeededRandom() * Math.PI
          });
        }

        // Spawn occasional extra life heart items
        if (getSeededRandom() < 0.006) {
          stateRef.current.lifeItems.push({
            id: `life_flight_${playerNumber || 'solo'}_${getSeededRandom()}`,
            x: getSeededRandom() * (CANVAS_WIDTH - 80) + 40,
            y: -150,
            radius: 12,
            collected: false,
            hoverOffset: getSeededRandom() * Math.PI
          });
        }

        // Spawn hostile flying swarms (slime / bee / rock)
        if (getSeededRandom() < 0.04 && stateRef.current.obstacles.length < 8) {
          const swarmTypeRand = getSeededRandom();
          let type: ObstacleType = 'moving-bee';
          if (swarmTypeRand < 0.35) {
            type = 'patrol-slime';
          } else if (swarmTypeRand < 0.65) {
            type = 'falling-rock';
          }
          
          stateRef.current.obstacles.push({
            id: `enemy_flight_${playerNumber || 'solo'}_${getSeededRandom()}`,
            x: getSeededRandom() * (CANVAS_WIDTH - 80) + 40,
            y: -150,
            width: type === 'falling-rock' ? 40 : 45,
            height: type === 'falling-rock' ? 40 : 45,
            type,
            vx: (getSeededRandom() - 0.5) * 4.5,
            animFrame: getSeededRandom() * 10
          });
        }
      }

      // Garbage collector: delete off-screen objects
      const deletionThreshold = CANVAS_HEIGHT + 300;
      stateRef.current.platforms = stateRef.current.platforms.filter(p => p.y < deletionThreshold || p.id === 'base');
      stateRef.current.coins = stateRef.current.coins.filter(c => c.y < deletionThreshold && !c.collected);
      stateRef.current.lifeItems = stateRef.current.lifeItems.filter(l => l.y < deletionThreshold && !l.collected);
      stateRef.current.obstacles = stateRef.current.obstacles.filter(o => o.y < deletionThreshold);

      return;
    }

    if (currentLevel.isWaterSurfBonus) {
      const currentHeightClimbed = stateRef.current.highPointClimbed;

      // Are we close to the target height, but haven't spawned the goal yet?
      if (currentHeightClimbed >= currentLevel.targetHeight && !stateRef.current.goalSpawned) {
        // Goal Island Platform!
        const goalPlat: Platform = {
          id: 'level-goal-temple',
          x: -500, // Starts offscreen left, moves right
          y: CANVAS_HEIGHT - 60,
          width: 800,
          height: 48,
          type: 'normal' // it moves right due to windForce later
        };
        stateRef.current.platforms.push(goalPlat);
        stateRef.current.goalHeightOffset = 0;
        stateRef.current.goalSpawned = true;
      } else if (!stateRef.current.goalSpawned) {
        if (stateRef.current.timer % 60 === 0) { // spawn waves occasionally
           stateRef.current.platforms.push({
             id: `wave_${playerNumber || 'solo'}_${getSeededRandom()}`,
             x: -150, 
             y: CANVAS_HEIGHT - 40 + getSeededRandom() * 15,
             width: 150,
             height: 20,
             type: 'wave'
           });
        }

        // Spawn floating gold coins from left to right
        if (getSeededRandom() < 0.04) {
          const isHigh = getSeededRandom() > 0.5;
          stateRef.current.coins.push({
            id: `coin_surf_${playerNumber || 'solo'}_${getSeededRandom()}`,
            x: -40,
            y: isHigh ? CANVAS_HEIGHT - 180 : CANVAS_HEIGHT - 90,
            radius: 12,
            collected: false,
            value: selectedSkin.id === 'goldy' ? 2 : 1,
            hoverOffset: getSeededRandom() * Math.PI
          });
        }

        // Spawn hostile obstacles (spikes floating, or slimes on surfboards)
        if (getSeededRandom() < 0.03 && stateRef.current.obstacles.length < 8) {
          const swarmTypeRand = getSeededRandom();
          let type: ObstacleType = 'spike';
          if (swarmTypeRand < 0.35) {
            type = 'patrol-slime';
          }
          
          stateRef.current.obstacles.push({
            id: `enemy_surf_${playerNumber || 'solo'}_${getSeededRandom()}`,
            x: -50,
            y: CANVAS_HEIGHT - 70,
            width: type === 'spike' ? 30 : 40,
            height: type === 'spike' ? 30 : 40,
            type,
            vx: getSeededRandom() * 2 + 1.5, // moving right
            animFrame: getSeededRandom() * 10
          });
        }
      }

      // Garbage collector: delete off-screen objects (moving left to right, so delete when > CANVAS_WIDTH + 100)
      stateRef.current.platforms = stateRef.current.platforms.filter(p => p.x < CANVAS_WIDTH + 500);
      stateRef.current.coins = stateRef.current.coins.filter(c => c.x < CANVAS_WIDTH + 200 && !c.collected);
      stateRef.current.obstacles = stateRef.current.obstacles.filter(o => o.x < CANVAS_WIDTH + 200);

      return;
    }

    const highestPlatform = stateRef.current.platforms.reduce((minPlat, plat) => {
      return plat.y < minPlat.y ? plat : minPlat;
    }, stateRef.current.platforms[0]);

    // Spawn more platforms if the peak altitude platform is approaching the top of logical bounds
    const screenBuffer = -500;
    if (highestPlatform && highestPlatform.y > screenBuffer) {
      let nextY = highestPlatform.y - 120;
      const currentHeightClimbed = stateRef.current.highPointClimbed;

      const newPlatformsSpawning: Platform[] = [];

      // Are we close to the Golden Level summit? Spawning the level final temple
      if (currentHeightClimbed >= currentLevel.targetHeight && !stateRef.current.goalSpawned) {
        // Goal Platform! Golden, massive and cozy
        const goalPlat: Platform = {
          id: 'level-goal-temple',
          x: CANVAS_WIDTH / 2 - 250,
          y: nextY - 120,
          width: 500,
          height: 48,
          type: 'normal'
        };
        newPlatformsSpawning.push(goalPlat);
        stateRef.current.goalHeightOffset = nextY - 120;
        stateRef.current.goalSpawned = true;
      } else if (!stateRef.current.goalSpawned) {
        // Normal random climb path generator
        for (let i = 0; i < 4; i++) {
          const typeRand = getSeededRandom();
          let type: PlatformType = 'normal';

          if (typeRand < 0.28 && currentLevel.id >= 2) {
            type = 'moving';
          } else if (typeRand < 0.42 && currentLevel.id >= 2) {
            type = 'bouncy';
          } else if (typeRand < 0.55 && currentLevel.id >= 3) {
            type = 'cloud';
          } else if (typeRand < 0.65 && currentLevel.id >= 4) {
            type = 'ice';
          }

          const width = type === 'cloud' ? 90 : getSeededRandom() * 35 + 115;
          const x = getSeededRandom() * (CANVAS_WIDTH - width - 100) + 50;

          const plat: Platform = {
            id: `plat_${playerNumber || 'solo'}_proc_${getSeededRandom()}`,
            x,
            y: nextY,
            width,
            height: 18,
            type
          };

          if (type === 'moving') {
            const moveSpeed = (0.6 + getSeededRandom() * 1.4) * (1 + currentLevel.id * 0.25);
            plat.vx = getSeededRandom() > 0.5 ? moveSpeed : -moveSpeed;
            plat.rangeX = [20, CANVAS_WIDTH - width - 20];
          }

          newPlatformsSpawning.push(plat);
          nextY -= (getSeededRandom() * 35 + 105 + currentLevel.id * 5); // higher jumps on advanced levels
        }
      }

      if (newPlatformsSpawning.length > 0) {
        stateRef.current.platforms = [...stateRef.current.platforms, ...newPlatformsSpawning];
        populateDecorations(newPlatformsSpawning);
      }
    }

    // Garbage collector: delete objects far below current viewport
    const deletionThreshold = CANVAS_HEIGHT + 300;
    stateRef.current.platforms = stateRef.current.platforms.filter(p => p.y < deletionThreshold || p.id === 'base');
    stateRef.current.coins = stateRef.current.coins.filter(c => c.y < deletionThreshold && !c.collected);
    stateRef.current.lifeItems = stateRef.current.lifeItems.filter(l => l.y < deletionThreshold && !l.collected);
    stateRef.current.obstacles = stateRef.current.obstacles.filter(o => o.y < deletionThreshold);
  };

  // Physics update logic
  const update = (dt: number) => {
    const { player, platforms, coins, obstacles, particles } = stateRef.current;
    if (!player) return;

    if (stateRef.current.petEndingActive) {
      updatePetEnding(dt);
      return;
    }

    // Custom Special Level Mechanics: Snowstorm Stage with random blizzards
    if (currentLevel.isSnowBonus) {
      // 1. Move flakes
      stateRef.current.snowflakes.forEach(flake => {
        flake.y += flake.vy * dt;
        const drift = Math.sin(Date.now() / 800 + flake.x) * 0.4;
        const currentSidewaysWind = currentLevel.hasWind ? (Math.sin(Date.now() / 1200) * currentLevel.windForce) : 0;
        
        // If storm is active, blow much harder!
        const stormActive = stateRef.current.snowstormTimer < 180;
        const stormWind = stormActive ? (Math.sin(Date.now() / 600) * 0.45) : 0;
        
        flake.x += (flake.vx + drift + currentSidewaysWind * 6.0 + stormWind * 12.0) * dt;

        // Screen wrap
        if (flake.y > CANVAS_HEIGHT) {
          flake.y = -10;
          flake.x = Math.random() * CANVAS_WIDTH;
        }
        if (flake.x < -10) flake.x = CANVAS_WIDTH + 10;
        if (flake.x > CANVAS_WIDTH + 10) flake.x = -10;
      });

      // 2. Snowstorm timer tick & random storm gales pushing player
      stateRef.current.snowstormTimer -= dt;
      if (stateRef.current.snowstormTimer <= 0) {
        stateRef.current.snowstormTimer = 440 + Math.random() * 400; // Next storm in 7-14 seconds
      }

      const stormActive = stateRef.current.snowstormTimer < 180; // Storm lasts ~3 seconds
      if (stormActive && !stateRef.current.gameEnded) {
        // Strong gust pushing player horizontally
        const gustForce = Math.sin(Date.now() / 600) * 0.28;
        player.vx += gustForce * dt;

        // Visual snowflake flurries
        if (Math.random() < 0.35 * dt) {
          particles.push({
            id: `snow_flurry_${Date.now()}_${Math.random()}`,
            x: gustForce > 0 ? -15 : CANVAS_WIDTH + 15,
            y: Math.random() * (CANVAS_HEIGHT - 100),
            vx: gustForce * 40.0 + (Math.random() - 0.5) * 6,
            vy: Math.random() * 2 + 1.2,
            radius: Math.random() * 3 + 1.5,
            color: '#FFFFFF',
            alpha: 0.9,
            life: 0,
            maxLife: 100
          });
        }
      }
    }

    // Custom Special Level Mechanics: Volcano Erupting Stage with rising lava
    if (currentLevel.isVolcanoBonus) {
      // Magma rising speed based on high point climbed (increases pressure as they climb!)
      const lavaRiseSpeed = 1.35 + Math.min(2.1, (stateRef.current.highPointClimbed / 2000) * 0.5);
      stateRef.current.lavaHeight -= lavaRiseSpeed * dt;

      // Anti-softlock constraint: never let lava fall more than 580px below the player
      if (stateRef.current.lavaHeight > player.y + 580) {
        stateRef.current.lavaHeight = player.y + 580;
      }

      // Check if player touched the molten magma
      const playerBottom = player.y + player.height / 2;
      if (playerBottom >= stateRef.current.lavaHeight - 12 && !player.isInvulnerable && !stateRef.current.gameEnded) {
        // Lava Damage!
        if (stateRef.current.shieldCount > 0) {
          stateRef.current.shieldCount -= 1;
          setHudShields(stateRef.current.shieldCount);
          player.isInvulnerable = true;
          player.invulnerabilityTimer = 75;
          player.vy = -15.5; // major propulsion boost back upwards to safety!
          playHitSound();
          createJumpDust(player.x, player.y, '#FB923C', 35);
          stateRef.current.shakeDuration = 20;
        } else {
          if (stateRef.current.lives > 1) {
            stateRef.current.lives -= 1;
            setHudLives(stateRef.current.lives);
            player.isInvulnerable = true;
            player.invulnerabilityTimer = 95;
            player.vy = -18.0; // massive upward blast to save them
            playHitSound();
            createJumpDust(player.x, player.y, '#EF4444', 40);
            stateRef.current.shakeDuration = 28;
          } else {
            // Melted / game over
            playHitSound();
            createJumpDust(player.x, player.y, '#FF3D00', 50);
            stateRef.current.shakeDuration = 35;
            triggerGameOver();
          }
        }
      }

      // Spawn ambient ascending lava ash ember particles
      if (Math.random() < 0.28 * dt) {
        particles.push({
          id: `lava_ember_${Date.now()}_${Math.random()}`,
          x: Math.random() * CANVAS_WIDTH,
          y: stateRef.current.lavaHeight + (Math.random() - 0.5) * 20,
          vx: (Math.random() - 0.5) * 2.5,
          vy: -Math.random() * 3.5 - 1.5,
          radius: Math.random() * 4 + 2.0,
          color: ['#F97316', '#EF4444', '#F59E0B', '#B91C1C'][Math.floor(Math.random() * 4)],
          alpha: 1.0,
          life: 0,
          maxLife: Math.random() * 40 + 30,
          gravity: -0.05
        });
      }
    }

    // Trail fire particles for Fire Skin ("Living Inferno")
    if (selectedSkin.id === 'fire-skin' && !stateRef.current.gameEnded && Math.random() < 0.45 * dt) {
      particles.push({
        id: `fire_trail_${Date.now()}_${Math.random()}`,
        x: player.x + (Math.random() - 0.5) * 16,
        y: player.y + player.height / 3 + (Math.random() * 8),
        vx: (Math.random() - 0.5) * 3,
        vy: Math.random() * 2 + 1, // flows relative to vector motion
        radius: Math.random() * 5 + 3,
        color: ['#F97316', '#EF4444', '#F59E0B', '#F87171'][Math.floor(Math.random() * 4)],
        alpha: 1,
        life: 0,
        maxLife: Math.random() * 25 + 15,
        gravity: -0.06 // float upwards lightly
      });
    }

    // Handle wind gusts sideways if level config asks for it
    if (currentLevel.hasWind) {
      player.vx += Math.sin(Date.now() / 1200) * currentLevel.windForce * dt;
    }

    // Spawn dropping objects from top of screen for level >= 2 after starting to climb
    if (currentLevel.id >= 2 && !stateRef.current.gameEnded && stateRef.current.highPointClimbed > 150) {
      stateRef.current.fallingCooldown -= dt;
      if (stateRef.current.fallingCooldown <= 0) {
        // Spawn frequency scales with level (approx. every 1.5 to 3.5 seconds)
        const baseInterval = Math.max(80, 220 - currentLevel.id * 20);
        stateRef.current.fallingCooldown = baseInterval;

        // Spawn centered around player horizontal or across screen
        const spawnX = Math.random() > 0.4 ? player.x + (Math.random() - 0.5) * 230 : Math.random() * CANVAS_WIDTH;
        const safeX = Math.max(20, Math.min(CANVAS_WIDTH - 20, spawnX));

        const id = `falling_rock_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        const fallingObs: Obstacle = {
          id,
          x: safeX,
          y: -60, // Start high above current viewpoint
          width: 30,
          height: 30,
          type: 'falling-rock',
          animFrame: Math.random() * 100
        };
        obstacles.push(fallingObs);
      }
    }

    // Apply invulnerability visual blink timer
    if (player.isInvulnerable) {
      player.invulnerabilityTimer -= dt;
      if (player.invulnerabilityTimer <= 0) {
        player.isInvulnerable = false;
      }
    }

    if (currentLevel.isPlaneBonus) {
      // 1. FREE-STEERING FLIGHT CONTROLS (Both tactile dragging and keyboard WSAD)
      const flySpeedY = 6.5;
      const flySpeedX = 7.0;

      if (stateRef.current.pointerDown) {
        const dx = stateRef.current.pointerX - player.x;
        const dy = stateRef.current.pointerY - player.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 8) {
          player.vx = (dx / dist) * flySpeedX;
          player.vy = (dy / dist) * flySpeedY;
          player.faceDirection = dx >= 0 ? 1 : -1;
          player.rotation = player.vx * 0.02;
        } else {
          player.vx *= 0.5;
          player.vy *= 0.5;
          player.rotation *= 0.5;
        }
      } else {
        // Keyboard & Joystick dynamic analog controls
        const joystickX = stateRef.current.joystickValueX || 0;
        const joystickY = stateRef.current.joystickValueY || 0;

        if (stateRef.current.keys.left || joystickX < -0.1) {
          const intensity = joystickX < -0.1 ? Math.min(1.2, Math.abs(joystickX)) : 1.0;
          player.vx = -flySpeedX * intensity;
          player.faceDirection = -1;
          player.rotation = -0.15 * intensity;
        } else if (stateRef.current.keys.right || joystickX > 0.1) {
          const intensity = joystickX > 0.1 ? Math.min(1.2, joystickX) : 1.0;
          player.vx = flySpeedX * intensity;
          player.faceDirection = 1;
          player.rotation = 0.15 * intensity;
        } else {
          player.vx *= 0.82;
          player.rotation *= 0.82;
        }

        if (stateRef.current.keys.up || joystickY < -0.1) {
          const intensity = joystickY < -0.1 ? Math.min(1.2, Math.abs(joystickY)) : 1.0;
          player.vy = -flySpeedY * intensity;
        } else if (stateRef.current.keys.down || joystickY > 0.1) {
          const intensity = joystickY > 0.1 ? Math.min(1.2, joystickY) : 1.0;
          player.vy = flySpeedY * intensity;
        } else {
          player.vy *= 0.82;
        }
      }

      player.x += player.vx * dt;
      player.y += player.vy * dt;

      // Bound container containment limits
      player.x = Math.max(player.width / 2, Math.min(CANVAS_WIDTH - player.width / 2, player.x));
      player.y = Math.max(140, Math.min(CANVAS_HEIGHT - 120, player.y));

      player.squashX += (1 - player.squashX) * 0.15 * dt;
      player.squashY += (1 - player.squashY) * 0.15 * dt;

      // 3. FLIGHT ALTITUDE & CAMERA AUTO SCROLL
      if (!stateRef.current.gameEnded && !stateRef.current.levelGoalTriggered) {
        stateRef.current.highPointClimbed += 4.5 * dt;
        player.score += 0.45 * dt; // Survival bonus score points

        // Scroll speed increases slowly with difficulty progress!
        const scrollSpeed = (3.8 + (stateRef.current.highPointClimbed / 1800)) * dt;
        stateRef.current.cameraY += scrollSpeed;

        // Scroll everyone downwards!
        platforms.forEach(plat => { if (plat.id !== 'base') plat.y += scrollSpeed; });
        coins.forEach(coin => { coin.y += scrollSpeed; });
        stateRef.current.lifeItems.forEach(life => { life.y += scrollSpeed; });
        obstacles.forEach(obs => { obs.y += scrollSpeed; });
        if (stateRef.current.goalSpawned) {
          stateRef.current.goalHeightOffset += scrollSpeed;
        }

        // Keep updating parent score
        onScoreUpdate(Math.round(player.score));

        // Manage progress HUD
        const currentPrg = Math.min(stateRef.current.highPointClimbed / currentLevel.targetHeight, 1.0);
        stateRef.current.levelProgress = currentPrg;
        setHudProgress(Math.floor(currentPrg * 100));
      }

      // BULLET LOGIC MOVED OUTSIDE
    }

    if (currentLevel.isWaterSurfBonus) {
      if (!stateRef.current.gameEnded && !stateRef.current.levelGoalTriggered) {
        // High speed surf!
        const surfSpeed = 6.0 * dt;
        stateRef.current.highPointClimbed += surfSpeed;
        player.score += 0.5 * dt;

        // In water surf, player is pushed right naturally relative to world, so world moves right!
        // We actually want the player to stay near the middle-right side of screen.
        // Let's constrain player X physically, or just let them move left/right and drag back.
        
        // Pushing force from water
        player.vx -= 0.1; // push left (so they drift left if they do nothing)
        if (player.x < 50) player.x = 50;

        // Move the world!
        platforms.forEach(plat => {
          if (plat.id !== 'base') plat.x += surfSpeed;
        });
        coins.forEach(coin => { coin.x += surfSpeed; });
        stateRef.current.obstacles.forEach(o => { o.x += surfSpeed; });
        stateRef.current.lifeItems.forEach(l => { l.x += surfSpeed; });
        stateRef.current.particles.forEach(p => { p.x += surfSpeed; });

        // Goal moving right
        if (stateRef.current.goalSpawned) {
          stateRef.current.goalHeightOffset += surfSpeed;
        }

        // Manage progress HUD
        onScoreUpdate(Math.round(player.score));
        const currentPrg = Math.min(stateRef.current.highPointClimbed / currentLevel.targetHeight, 1.0);
        stateRef.current.levelProgress = currentPrg;
        setHudProgress(Math.floor(currentPrg * 100));

        // Generate waves / visual water particles
        if (getSeededRandom() < 0.1) {
          stateRef.current.particles.push({
            x: -20,
            y: CANVAS_HEIGHT - 30 + getSeededRandom() * 20,
            vx: surfSpeed + getSeededRandom() * 2,
            vy: (getSeededRandom() - 0.5),
            radius: getSeededRandom() * 3 + 2,
            color: '#7DD3FC',
            alpha: 0.8,
            life: 0,
            maxLife: 80
          });
        }
      }
    }

    if (currentLevel.isPlaneBonus || currentLevel.isHorrorBonus) {
      // AUTO-FIRE CONSTANT GUN AMMUNITION
      if (Date.now() - stateRef.current.lastFiredTime > 220 && !stateRef.current.gameEnded && !stateRef.current.levelGoalTriggered) {
        stateRef.current.lastFiredTime = Date.now();
        playCoinSound();
        stateRef.current.bullets.push({
          id: `bullet_${Date.now()}_${Math.random()}`,
          x: player.x,
          y: player.y - 20,
          vx: 0,
          vy: -13,
          radius: 5,
          color: currentLevel.isHorrorBonus ? '#FDE047' : '#34D399', // Yellow light beam for horror
          life: 0,
          maxLife: 60
        });
      }
    }

    // 4. BULLETS UPDATES & ASTEROID/ENEMY ENCOUNTERS EXPLOSIONS
    stateRef.current.bullets.forEach(b => {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life += dt;
      
      if (Math.random() < 0.25) {
        particles.push({
          id: `bullet_spark_${Date.now()}_${Math.random()}`,
          x: b.x,
          y: b.y + 6,
          vx: (Math.random() - 0.5) * 2,
          vy: 2.5,
          radius: Math.random() * 2 + 1,
          color: b.color,
          alpha: 0.75,
          life: 0,
          maxLife: 15
        });
      }
    });
    stateRef.current.bullets = stateRef.current.bullets.filter(b => b.life < b.maxLife && b.y > -50);

    stateRef.current.bullets.forEach(bullet => {
      obstacles.forEach(obs => {
        const nearestX = Math.max(obs.x, Math.min(bullet.x, obs.x + obs.width));
        const nearestY = Math.max(obs.y, Math.min(bullet.y, obs.y + obs.height));
        const dist = Math.hypot(bullet.x - nearestX, bullet.y - nearestY);

        if (dist < bullet.radius + Math.max(obs.width, obs.height) / 2) {
          // Smash explosion!
          for (let i = 0; i < 15; i++) {
            particles.push({
              id: `enemy_dmg_${Date.now()}_${Math.random()}`,
              x: nearestX,
              y: nearestY,
              vx: (Math.random() - 0.5) * 8,
              vy: (Math.random() - 0.5) * 8,
              radius: Math.random() * 4.5 + 2,
              color: obs.type === 'falling-rock' ? '#FB923C' : (obs.type === 'ghost' ? '#FDE047' : '#E11D48'),
              alpha: 1,
              life: 0,
              maxLife: 30
            });
          }
          playSpringSound();

          bullet.life = 999; // kill bullet
          
          // Remove obstacle
          stateRef.current.obstacles = obstacles.filter(o => o.id !== obs.id);

          // Grant scores and drop coin!
          player.score += 200 * scoreMultiplier;
          onScoreUpdate(Math.round(player.score));

          coins.push({
            id: `flight_loot_${Date.now()}_${Math.random()}`,
            x: obs.x + obs.width / 2,
            y: obs.y + obs.height / 2,
            radius: 11,
            collected: false,
            value: 2,
            hoverOffset: Math.random() * Math.PI
          });
        }
      });
    });
    
    if (!currentLevel.isPlaneBonus) {
      // Horizontal Movement Input Processing
      const speed = 0.9;
      const friction = 0.82;
      const iceFriction = 0.975; // Low friction sliding

      // Check if player is on an ice platform for slide-physics calculations
      let onIce = false;
      // Iterate platforms to verify ice slides
      for (const plat of platforms) {
        if (
          player.x + player.radius > plat.x &&
          player.x - player.radius < plat.x + plat.width &&
          Math.abs(player.y + player.height / 2 - plat.y) < 6 &&
          player.vy >= 0
        ) {
          if (plat.type === 'ice') {
            onIce = true;
            break;
          }
        }
      }

      const currentFriction = onIce ? iceFriction : friction;

      let touchLeft = false;
      let touchRight = false;

      const tiltLeft = stateRef.current.tiltX < -5;
      const tiltRight = stateRef.current.tiltX > 5;

      const joystickX = stateRef.current.joystickValueX || 0;

      if (stateRef.current.keys.left || touchLeft || tiltLeft || joystickX < -0.1) {
        // Boost speed smoothly based on joystick pull intensity
        const axisIntensity = joystickX < -0.1 ? Math.min(1.2, Math.abs(joystickX)) : 1.0;
        let multiplier = axisIntensity;
        if (tiltLeft && stateRef.current.tiltX < -15) multiplier = 1.3;
        player.vx -= speed * multiplier * dt;
        player.faceDirection = -1;
        player.rotation -= 0.08 * dt * axisIntensity;
      } else if (stateRef.current.keys.right || touchRight || tiltRight || joystickX > 0.1) {
        const axisIntensity = joystickX > 0.1 ? Math.min(1.2, joystickX) : 1.0;
        let multiplier = axisIntensity;
        if (tiltRight && stateRef.current.tiltX > 15) multiplier = 1.3;
        player.vx += speed * multiplier * dt;
        player.faceDirection = 1;
        player.rotation += 0.08 * dt * axisIntensity;
      } else {
        // Natural inertia deceleration
        player.vx *= Math.pow(currentFriction, dt);
        player.rotation *= Math.pow(0.85, dt);
      }

      // Cap horizontal speed
      const maxSpeed = 10;
      if (player.vx > maxSpeed) player.vx = maxSpeed;
      if (player.vx < -maxSpeed) player.vx = -maxSpeed;

      // Apply Player position changes
      player.x += player.vx * dt;

      // Screen border wrap-around logic
      if (player.x < -player.width / 2) {
        player.x = CANVAS_WIDTH + player.width / 2;
      } else if (player.x > CANVAS_WIDTH + player.width / 2) {
        player.x = -player.width / 2;
      }

      // Gravity acceleration (Sky Dreamer gets 12% lower gravity multiplier)
      const effectiveGravity = selectedSkin.id === 'sky-dreamer' ? (currentLevel.gravity * 0.88) : selectedSkin.id === 'alien-ufo' ? (currentLevel.gravity * 0.85) : currentLevel.gravity;
      player.vy += effectiveGravity * dt;
      player.y += player.vy * dt;

      // Squash & Stretch restoration animations over time
      player.squashX += (1 - player.squashX) * 0.15 * dt;
      player.squashY += (1 - player.squashY) * 0.15 * dt;

      // 1. Collisions: Bounce check with platforms
      platforms.forEach(plat => {
        // Ignore colliders if falling/broken cloud or moving upward
        if (player.vy < 0 || plat.broken) return;

        const platTop = plat.y;
        const characterBottom = player.y + player.height / 2;

        // Vertical threshold check & dynamic bounding box overlap math
        if (
          player.x + player.radius - 8 > plat.x &&
          player.x - player.radius + 8 < plat.x + plat.width &&
          characterBottom >= platTop &&
          characterBottom - player.vy * dt <= platTop + 14
        ) {
          // Successful landing! Set physics bounce
          player.y = platTop - player.height / 2;
          player.vy = -10.5; // cartoon automatic trampoline bounce!
          player.hasDoubleJump = true;

          if (plat.id === 'level-goal-temple' && !stateRef.current.levelGoalTriggered) {
            stateRef.current.levelGoalTriggered = true;
            playLevelUpSound();

            // Spawn beautiful festive confetti stars!
            for (let idx = 0; idx < 4; idx++) {
              setTimeout(() => {
                for (let i = 0; i < 40; i++) {
                  particles.push({
                    id: `confetti_${Date.now()}_${i}_${idx}`,
                    x: CANVAS_WIDTH / 2 + (Math.random() - 0.5) * 400,
                    y: plat.y - 20,
                    vx: (Math.random() - 0.5) * 12,
                    vy: -Math.random() * 8 - 4,
                    radius: Math.random() * 6 + 3,
                    color: ['#FBBF24', '#34D399', '#60A5FA', '#F472B6', '#A78BFA'][Math.floor(Math.random() * 5)],
                    alpha: 1,
                    life: 0,
                    maxLife: Math.random() * 60 + 60,
                    gravity: 0.2
                  });
                }
              }, idx * 220);
            }

            const endingCoins = player.coins;
            setTimeout(() => {
              onLevelComplete(endingCoins);
            }, 1800);
          }

          // Trigger squash graphics
          player.squashX = 1.35;
          player.squashY = 0.65;

          // Sound cue
          if (plat.id !== 'level-goal-temple') {
            playJumpSound();
          }

          // Create landing particles
          createJumpDust(player.x, plat.y, plat.type === 'ice' ? '#93C5FD' : '#A7F3D0', 8);

          // Interactive Cloud breaking state
          if (plat.type === 'cloud') {
            // Chippie Pup landing coin booster!
            if (selectedPet && selectedPet.id === 'pup') {
              player.coins += 1;
              stateRef.current.runCoins += 1;
              onCoinsCollected(1);
              // Spawn rich golden spark stars!
              for (let i = 0; i < 6; i++) {
                particles.push({
                  id: `pup_coin_spark_${Date.now()}_${Math.random()}`,
                  x: player.x,
                  y: plat.y - 12,
                  vx: (Math.random() - 0.5) * 5,
                  vy: -Math.random() * 4 - 2,
                  radius: Math.random() * 2 + 2,
                  color: '#FBBF24',
                  alpha: 1,
                  life: 0,
                  maxLife: 30,
                  gravity: 0.1
                });
              }
            }

            // Mochi Cat soft fluff landing cushion probability (60% to save cloud!)
            if (selectedPet && selectedPet.id === 'cat' && Math.random() < 0.6) {
              // Cloud doesn't disintegrate! Show pretty pink hearts
              for (let i = 0; i < 8; i++) {
                particles.push({
                  id: `cat_cloud_cushion_${Date.now()}_${Math.random()}`,
                  x: plat.x + Math.random() * plat.width,
                  y: plat.y,
                  vx: (Math.random() - 0.5) * 3,
                  vy: -Math.random() * 3 - 1,
                  radius: Math.random() * 2.5 + 1.5,
                  color: '#F472B6',
                  alpha: 1,
                  life: 0,
                  maxLife: 35,
                  gravity: 0.05
                });
              }
            } else {
              plat.broken = true;
              plat.breakTimer = 8; // countdown to puffing out
              playCloudBreakSound();
              createJumpDust(plat.x + plat.width / 2, plat.y, '#D1D5DB', 18);
            }
          }

          // Spring acceleration booster option
          if (plat.type === 'bouncy') {
            player.vy = -18.0; // high elevation spring thrust!
            player.squashX = 0.55;
            player.squashY = 1.45;
            playSpringSound();
            createJumpDust(player.x, plat.y - 10, '#FBBF24', 20);
          }
        }
      });

      // 2. Spacebar Active Double-Jump helper
      if (stateRef.current.keys.space && player.hasDoubleJump) {
        // Consume keypress so it doesn't fire consecutively
        stateRef.current.keys.space = false;
        player.hasDoubleJump = false;

        // Add manual boost jump support (Fire Fury jumps 15% higher)
        const boostForce = selectedSkin.id === 'fire-fury' ? -15.5 : -13.5;
        player.vy = boostForce;
        player.squashX = 0.6;
        player.squashY = 1.4;
        
        playSpringSound();
        createJumpDust(player.x, player.y + player.height / 2, '#FDBA74', 16);

        if (selectedSkin.id === 'alien-ufo') {
          // Epic green plasma thrust beams shooting down
          for (let i = 0; i < 24; i++) {
            particles.push({
              id: `ufo_thrust_${Date.now()}_${Math.random()}`,
              x: player.x + (Math.random() - 0.5) * 16,
              y: player.y + 10 + Math.random() * 8,
              vx: (Math.random() - 0.5) * 3.5,
              vy: Math.random() * 8 + 4, // rapid downward propulsion
              radius: Math.random() * 4.5 + 2,
              color: '#10B981', // Alien cosmic green
              alpha: 1.0,
              life: 0,
              maxLife: Math.random() * 15 + 10,
              gravity: 0.1
            });
          }
        }
      }
    }

    // Handles Cloud platform disintegration delay animations
    platforms.forEach(plat => {
      if (plat.broken && plat.breakTimer !== undefined && plat.breakTimer > 0) {
        plat.breakTimer -= dt;
      }
    });

    // Translate/Update sliding moving platforms
    platforms.forEach(plat => {
      if (plat.type === 'moving' && plat.vx && plat.rangeX) {
        plat.x += plat.vx * dt;
        if (plat.x <= plat.rangeX[0] || plat.x >= plat.rangeX[1]) {
          plat.vx = -plat.vx; // Reverse directions cleanly
        }
      }
    });

    // Move Patrol slimes on platforms
    obstacles.forEach(obs => {
      if (obs.type === 'patrol-slime' && obs.vx && obs.rangeX) {
        obs.x += obs.vx * dt;
        if (obs.x <= obs.rangeX[0]) {
          obs.x = obs.rangeX[0];
          obs.vx = -obs.vx;
        } else if (obs.x >= obs.rangeX[1]) {
          obs.x = obs.rangeX[1];
          obs.vx = -obs.vx;
        }

        // Tiny animation frames cycling
        obs.animFrame = (obs.animFrame || 0) + 0.15 * dt;
      } else if (obs.type === 'falling-rock') {
        // Fall downwards with velocity scaling based on level config
        const fallSpeed = 3.2 + (currentLevel.id * 0.35);
        obs.y += fallSpeed * dt;

        // Wiggle/spin visually
        obs.animFrame = (obs.animFrame || 0) + 0.08 * dt;
        obs.x += Math.sin(obs.animFrame) * 0.8 * dt;
      } else if (obs.type === 'ghost') {
        // Floating towards the player menacingly
        const dx = player.x - obs.x;
        const dy = player.y - obs.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 600) { // Only track if close enough
          obs.vx = (dx / dist) * 1.5;
          obs.vy = (dy / dist) * 1.5;
        } else {
          // Idle floating
          if (!obs.vx) obs.vx = 0;
          if (!obs.vy) obs.vy = 0;
        }

        obs.x += (obs.vx || 0) * dt;
        obs.y += (obs.vy || 0) * dt;
        obs.animFrame = (obs.animFrame || 0) + 0.05 * dt;
      }
    });

    // 3. Coins Collection Collision Matrix
    coins.forEach(coin => {
      if (coin.collected) return;

      const dist = Math.hypot(player.x - coin.x, player.y - coin.y);
      // Magnetic pull perk for special skins (Neon star has double the pull force, Berry & Goldy have 60px)
      let magneticRange = (selectedSkin.id === 'neon-star') ? 120 : (selectedSkin.id === 'berry' || selectedSkin.id === 'goldy') ? 60 : 25;

      // Quantum Drone companion multiplies this magnetic range by +40% (or more depending on skin)!
      if (selectedPet && selectedPet.id === 'drone') {
        magneticRange = magneticRange * 1.4 + 40;
      }

      if (dist < magneticRange && !coin.collected) {
        if (dist < player.radius + coin.radius + 12) {
          // Collected!
          coin.collected = true;
          
          let pickedValue = coin.value;
          if (selectedSkin.id === 'neon-star') {
            pickedValue += 2; // +2 bonus coins per pick
          }
          player.coins += pickedValue;
          stateRef.current.runCoins += pickedValue;

          // Check for awarding extra life back on every 20 coins!
          if (stateRef.current.runCoins >= 20) {
            const extraLivesToGain = Math.floor(stateRef.current.runCoins / 20);
            stateRef.current.runCoins %= 20; // keep remainder
            
            // Gain extra lives up to a maximum of 5 lives
            const maxLivesLimit = 5;
            if (stateRef.current.lives < maxLivesLimit) {
              stateRef.current.lives = Math.min(maxLivesLimit, stateRef.current.lives + extraLivesToGain);
              setHudLives(stateRef.current.lives);
              playLevelUpSound(); // nice sound celebration!
              
              // Spawn some green hearts or golden sparkles!
              for (let i = 0; i < 15; i++) {
                particles.push({
                  id: `heart_gain_${Date.now()}_${i}`,
                  x: player.x,
                  y: player.y,
                  vx: (Math.random() - 0.5) * 8,
                  vy: (Math.random() - 0.5) * 8 - 3,
                  radius: Math.random() * 4 + 4,
                  color: '#EF4444',
                  alpha: 1,
                  life: 0,
                  maxLife: 40 + Math.random() * 20,
                  gravity: 0.1
                });
              }
            }
          }
          
          let addedScore = coin.value * 25 * scoreMultiplier;
          if (selectedSkin.id === 'goldy' || selectedSkin.id === 'neon-star') {
            addedScore *= 2; // Double points
          }
          player.score += addedScore;

          playCoinSound();
          createCoinBurst(coin.x, coin.y);

          // Update parent state
          onCoinsCollected(pickedValue);
        } else {
          // Slide towards player magnetically!
          const angle = Math.atan2(player.y - coin.y, player.x - coin.x);
          coin.x += Math.cos(angle) * 3.5 * dt;
          coin.y += Math.sin(angle) * 3.5 * dt;
        }
      }
    });

    // 3b. Life Items (Heart) Pickups Collision Matrix
    stateRef.current.lifeItems.forEach(life => {
      if (life.collected) return;

      const dist = Math.hypot(player.x - life.x, player.y - life.y);
      // Magnetic pull range for heart (cozy 40px, or 100px for special magnetic skins)
      const magneticRange = (selectedSkin.id === 'neon-star') ? 120 : (selectedSkin.id === 'berry' || selectedSkin.id === 'goldy') ? 60 : 25;

      if (dist < magneticRange && !life.collected) {
        if (dist < player.radius + life.radius + 12) {
          // Collected!
          life.collected = true;

          // Gain 1 extra life up to a maximum of 5
          const maxLivesLimit = 5;
          if (stateRef.current.lives < maxLivesLimit) {
            stateRef.current.lives += 1;
            setHudLives(stateRef.current.lives);
          }
          
          playLevelUpSound(); // premium heart collection sound
          
          // Spawn heart bubbles!
          for (let i = 0; i < 20; i++) {
            particles.push({
              id: `heart_bubble_${Date.now()}_${i}`,
              x: life.x,
              y: life.y,
              vx: (Math.random() - 0.5) * 7,
              vy: Math.random() * -6 - 2,
              radius: Math.random() * 4 + 4,
              color: '#F43F5E', // Rose 500
              alpha: 1,
              life: 0,
              maxLife: 50,
              gravity: 0.1
            });
          }
        } else {
          // Magnetic draw
          const angle = Math.atan2(player.y - life.y, player.x - life.x);
          life.x += Math.cos(angle) * 3.5 * dt;
          life.y += Math.sin(angle) * 3.5 * dt;
        }
      }
    });

    // 4. Obstacles Collision Check
    obstacles.forEach(obs => {
      // Direct bonding container calculation
      const obsLeft = obs.x;
      const obsRight = obs.x + obs.width;
      const obsTop = obs.y;
      const obsBottom = obs.y + obs.height;

      const playerLeft = player.x - player.radius;
      const playerRight = player.x + player.radius;
      const playerTop = player.y - player.height / 2;
      const playerBottom = player.y + player.height / 2;

      // Overlap checking
      if (
        playerRight > obsLeft &&
        playerLeft < obsRight &&
        playerBottom > obsTop &&
        playerTop < obsBottom
      ) {
        // Mario-style stomp mechanic: Landing on top of slimes stomps them!
        if (obs.type === 'patrol-slime' && player.vy > 1.0 && playerBottom < obsTop + 14) {
          // Defeated! Bounce character high and explode slime
          player.vy = -12.0;

          // Points boost!
          player.score += 200 * scoreMultiplier;
          onScoreUpdate(Math.floor(player.score));

          // Play squishy sound & explode slime graphics
          playSpringSound();
          createJumpDust(obs.x + obs.width / 2, obs.y + 10, '#EC4899', 20);

          // Delete/Move obstacle out of active list
          obstacles.splice(obstacles.indexOf(obs), 1);
        } else {
          // Take hit! Double check invulnerability frames
          if (!player.isInvulnerable) {
            if (stateRef.current.shieldCount > 0) {
              // Shield absorbed blast
              stateRef.current.shieldCount -= 1;
              setHudShields(stateRef.current.shieldCount);
              player.isInvulnerable = true;
              player.invulnerabilityTimer = 70; // invincible visual for 70 frames
              player.vy = -7.5; // kickback bounce
              playHitSound();
              createJumpDust(player.x, player.y, '#93C5FD', 25);
              stateRef.current.shakeDuration = 18; // screen shake feedback
            } else {
              // Deduct a life
              if (stateRef.current.lives > 1) {
                stateRef.current.lives -= 1;
                setHudLives(stateRef.current.lives);
                player.isInvulnerable = true;
                player.invulnerabilityTimer = 90; // invulnerable flashing for 90 frames (~1.5s)
                player.vy = -12.0; // high recoil bounce upwards to recover
                player.vx = player.vx * -1.2;
                playHitSound();
                createJumpDust(player.x, player.y, '#EF4444', 30);
                stateRef.current.shakeDuration = 25;
              } else {
                // Ouch! Game Over trigger
                playHitSound();
                createJumpDust(player.x, player.y, '#EF4444', 35);
                stateRef.current.shakeDuration = 30;
                triggerGameOver();
              }
            }
          }
        }
      }
    });

    if (!currentLevel.isPlaneBonus && !currentLevel.isWaterSurfBonus) {
      // 5. CAMERA System: Screen tracking and scrolling
      // If player reaches above the critical high water mark, scroll upward!
      const triggerThreshold = CANVAS_HEIGHT * 0.42;
      if (player.y < triggerThreshold) {
        const scrollDiff = triggerThreshold - player.y;
        player.y = triggerThreshold;

        // Shift camera altitude tracking
        stateRef.current.cameraY += scrollDiff;
        stateRef.current.highPointClimbed += scrollDiff;

        if (stateRef.current.goalSpawned) {
          stateRef.current.goalHeightOffset += scrollDiff;
        }

        // Move platforms, coins, obstacles, particles downwards
        platforms.forEach(plat => {
          plat.y += scrollDiff;
          if (plat.rangeX) {
            // Shift horizontal ranges proportionately
          }
        });
        coins.forEach(coin => coin.y += scrollDiff);
        stateRef.current.lifeItems.forEach(life => life.y += scrollDiff);
        obstacles.forEach(obs => {
          obs.y += scrollDiff;
          if (obs.rangeX) {
            obs.rangeX[0] += 0; // range is absolute
          }
        });
        particles.forEach(p => p.y += scrollDiff);

        if (currentLevel.isVolcanoBonus) {
          stateRef.current.lavaHeight += scrollDiff;
        }

        // Track relative high score
        if (stateRef.current.highPointClimbed > stateRef.current.maxReachedHeight) {
          stateRef.current.maxReachedHeight = stateRef.current.highPointClimbed;
          player.score = Math.floor(stateRef.current.maxReachedHeight / 4) + (player.coins * 50);
          onScoreUpdate(Math.floor(player.score));
        }

        // Calculate level progress (capped at 1.0)
        const currentPrg = Math.min(stateRef.current.highPointClimbed / currentLevel.targetHeight, 1.0);
        stateRef.current.levelProgress = currentPrg;
        setHudProgress(Math.floor(currentPrg * 100));
      }
    }

    // Generate upcoming hurdles and steps dynamically
    generateWorldSlice();

    // 6. Level Finished Gold Goal platform checker
    if (stateRef.current.goalSpawned && !stateRef.current.levelGoalTriggered) {
      const goalTriggerY = stateRef.current.goalHeightOffset;
      
      let touchedGoal = false;
      if (currentLevel.isWaterSurfBonus) {
        const goalPlat = platforms.find(p => p.id === 'level-goal-temple');
        if (goalPlat && 
            player.x + player.radius > goalPlat.x && 
            player.x - player.radius < goalPlat.x + goalPlat.width && 
            player.y + player.height/2 >= goalPlat.y && 
            player.y + player.height/2 <= goalPlat.y + 20) {
          touchedGoal = true;
        }
      } else {
        if (Math.abs(player.y + player.height / 2 - goalTriggerY) < 14 && player.x > CANVAS_WIDTH / 2 - 250 && player.x < CANVAS_WIDTH / 2 + 250) {
          touchedGoal = true;
        }
      }
      
      if (touchedGoal) {
        stateRef.current.levelGoalTriggered = true;
        playLevelUpSound();

        // Spawn beautiful festive confetti stars!
        for (let idx = 0; idx < 4; idx++) {
          setTimeout(() => {
            for (let i = 0; i < 40; i++) {
              particles.push({
                id: `confetti_${Date.now()}_${i}_${idx}`,
                x: CANVAS_WIDTH / 2 + (Math.random() - 0.5) * 400,
                y: goalTriggerY - 20,
                vx: (Math.random() - 0.5) * 12,
                vy: -Math.random() * 8 - 4,
                radius: Math.random() * 6 + 3,
                color: ['#FBBF24', '#34D399', '#60A5FA', '#F472B6', '#A78BFA'][Math.floor(Math.random() * 5)],
                alpha: 1,
                life: 0,
                maxLife: Math.random() * 60 + 60,
                gravity: 0.2
              });
            }
          }, idx * 220);
        }

        const endingCoins = stateRef.current.player ? stateRef.current.player.coins : 0;
        setTimeout(() => {
          onLevelComplete(endingCoins);
        }, 1800);
      }
    }

    // 7. Fall off warning trigger / Live recovery
    if (player.y > CANVAS_HEIGHT + 30 && !stateRef.current.gameEnded) {
      if (stateRef.current.lives > 1) {
        stateRef.current.lives -= 1;
        setHudLives(stateRef.current.lives);
        playFallSound();

        // Let's find a safe platform to spawn them on
        // Active standard or bouncy platforms currently on screen
        let safePlat: Platform | undefined;
        
        if (currentLevel.isWaterSurfBonus) {
           safePlat = platforms.find(p => p.x < CANVAS_WIDTH && p.x > 0);
        } else {
           safePlat = platforms.find(p => p.y < CANVAS_HEIGHT - 120 && p.y > 100 && p.type !== 'cloud');
        }

        if (!safePlat) {
          safePlat = platforms[0];
        }

        if (safePlat) {
          player.x = safePlat.x + safePlat.width / 2;
          player.y = safePlat.y - 45;
        } else {
          // If all else fails, spawn them in center with a fresh safety platform
          player.x = CANVAS_WIDTH / 2;
          player.y = CANVAS_HEIGHT / 2 - 50;

          platforms.push({
            id: `safety_plat_${Date.now()}`,
            x: CANVAS_WIDTH / 2 - 80,
            y: CANVAS_HEIGHT / 2 + 50,
            width: 160,
            height: 24,
            type: currentLevel.isWaterSurfBonus ? 'wave' : 'standard',
            color: '#10B981'
          });
        }
        player.vy = -12.5; // kick them back upwards
        player.vx = 0;
        player.isInvulnerable = true;
        player.invulnerabilityTimer = 90;
        stateRef.current.shakeDuration = 15;
      } else {
        triggerGameOver();
      }
    }

    // Update particles physics
    particles.forEach(p => {
      if (p.gravity) {
        p.vy += p.gravity * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life += dt;
      p.alpha = Math.max(1 - p.life / p.maxLife, 0);
    });

    // Delete dead particles
    stateRef.current.particles = particles.filter(p => p.life < p.maxLife);

    // ==========================================
    // COMPANION PET PHYSICS & PASSIVES UPDATES
    // ==========================================
    if (selectedPet && selectedPet.id !== 'none' && player) {
      const pet = stateRef.current.pet;
      
      // Target position is offset from player based on facing direction
      const targetX = player.x - 44 * player.faceDirection;
      const targetY = player.y - 15;
      
      // Smooth tracking (elastic trailing)
      pet.x += (targetX - pet.x) * 0.15 * dt;
      pet.y += (targetY - pet.y) * 0.15 * dt;
      
      // Floating wave animation helper timer
      pet.bounceTimer = Math.max(0, pet.bounceTimer - dt);
      
      // Auto-jump synchronization: if player jump is initiated
      const isPlayerMovingUp = player.vy < -1;
      if (isPlayerMovingUp && pet.prevPlayerGrounded) {
        pet.bounceTimer = 16; // trigger a jump compression
        
        // Spawn pet action micro sparkles!
        const colors = 
          selectedPet.id === 'phoenix' ? ['#F59E0B', '#EF4444', '#FBBF24'] :
          selectedPet.id === 'dragon' ? ['#F97316', '#EF4444'] :
          selectedPet.id === 'drone' ? ['#10B981', '#6EE7B7'] :
          selectedPet.id === 'cat' ? ['#EC4899', '#F472B6', '#FFF'] :
          ['#60A5FA', '#93C5FD'];
          
        for (let i = 0; i < 4; i++) {
          particles.push({
            id: `pet_jump_spark_${Date.now()}_${Math.random()}`,
            x: pet.x,
            y: pet.y + 10,
            vx: (Math.random() - 0.5) * 4,
            vy: -Math.random() * 3 - 1,
            radius: Math.random() * 2 + 1.5,
            color: colors[Math.floor(Math.random() * colors.length)],
            alpha: 1,
            life: 0,
            maxLife: 25,
            gravity: 0.04
          });
        }
      }
      pet.prevPlayerGrounded = !isPlayerMovingUp;

      // Periodically emit tiny floating fairy trail bubbles from the pet!
      if (Math.random() < 0.12 * dt) {
        const trailColor = 
          selectedPet.id === 'phoenix' ? '#FBBF24' :
          selectedPet.id === 'dragon' ? '#EF4444' :
          selectedPet.id === 'drone' ? '#34D399' :
          selectedPet.id === 'cat' ? '#F472B6' :
          '#60A5FA';
          
        particles.push({
          id: `pet_trail_${Date.now()}_${Math.random()}`,
          x: pet.x,
          y: pet.y + 4,
          vx: (Math.random() - 0.5) * 1.5,
          vy: Math.random() * 1.2 + 0.3,
          radius: Math.random() * 2 + 1.5,
          color: trailColor,
          alpha: 0.85,
          life: 0,
          maxLife: 35,
          gravity: -0.01 // float upwards slightly!
        });
      }

      // Smoky dragon fires blaze bullets upward to clear path
      if (selectedPet.id === 'dragon') {
        if (!pet.lastFireTime) {
          pet.lastFireTime = 0;
        }
        if (Date.now() - pet.lastFireTime > 1650 && !stateRef.current.gameEnded && !stateRef.current.levelGoalTriggered) {
          pet.lastFireTime = Date.now();
          // Spawn dragon fireball bullet!
          stateRef.current.bullets.push({
            id: `dragon_bullet_${Date.now()}_${Math.random()}`,
            x: pet.x,
            y: pet.y - 12,
            vx: (Math.random() - 0.5) * 2,
            vy: -15, // fast upwards fireball
            radius: 7,
            color: '#F97316',
            life: 0,
            maxLife: 90
          });

          // Flashy fireball particles!
          for (let i = 0; i < 5; i++) {
            particles.push({
              id: `dragon_fireball_spark_${Date.now()}_${i}`,
              x: pet.x,
              y: pet.y - 12,
              vx: (Math.random() - 0.5) * 6,
              vy: -Math.random() * 5 - 2,
              radius: Math.random() * 2.5 + 2,
              color: '#EF4444',
              alpha: 1,
              life: 0,
              maxLife: 20,
              gravity: 0.05
            });
          }
        }
      }
    }

    // Sync HUD displays in React
    setHudCoins(player.coins);
    setHudScore(Math.floor(player.score));

    // Handle screen shaking feedback from hits
    if (stateRef.current.shakeDuration > 0) {
      stateRef.current.shakeDuration -= dt;
    }
  };

  // Canvas visual rendering routine
  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { player, platforms, coins, obstacles, particles, levelProgress } = stateRef.current;

    // Reset translation matrix and apply visual screenshake offset
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (stateRef.current.shakeDuration > 0) {
      const dx = (Math.random() - 0.5) * 12;
      const dy = (Math.random() - 0.5) * 12;
      ctx.translate(dx, dy);
    }

    // DRAW BACKGROUND SKY GRADIENT
    const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    skyGrad.addColorStop(0, currentLevel.theme.skyTop);
    skyGrad.addColorStop(0.6, currentLevel.theme.skyBottom);
    skyGrad.addColorStop(1, '#FEF3C7'); // Sunset bottom sand warm yellow
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // DRAW PARALLAX CLOUDS (Subtle backdrops)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    const slowTime = Date.now() * 0.0003;
    // Cloud 1
    ctx.beginPath();
    ctx.arc(((slowTime * 15) % (CANVAS_WIDTH + 300)) - 150, 120, 50, 0, Math.PI * 2);
    ctx.arc(((slowTime * 15) % (CANVAS_WIDTH + 300)) - 100, 110, 70, 0, Math.PI * 2);
    ctx.arc(((slowTime * 15) % (CANVAS_WIDTH + 300)) - 50, 120, 50, 0, Math.PI * 2);
    ctx.fill();

    // Cloud 2
    ctx.beginPath();
    ctx.arc((CANVAS_WIDTH - ((slowTime * 10) % (CANVAS_WIDTH + 350))) + 100, 240, 45, 0, Math.PI * 2);
    ctx.arc((CANVAS_WIDTH - ((slowTime * 10) % (CANVAS_WIDTH + 350))) + 150, 230, 60, 0, Math.PI * 2);
    ctx.arc((CANVAS_WIDTH - ((slowTime * 10) % (CANVAS_WIDTH + 350))) + 200, 240, 45, 0, Math.PI * 2);
    ctx.fill();

    // WIND FLOW EFFECT line streaks for Level 3
    if (currentLevel.hasWind) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 3;
      const windYBase1 = (Date.now() / 6) % 1200;
      ctx.beginPath();
      ctx.moveTo(-100 + windYBase1, 150);
      ctx.lineTo(200 + windYBase1, 150);
      ctx.moveTo(-300 + windYBase1, 420);
      ctx.lineTo(50 + windYBase1, 420);
      ctx.moveTo(-500 + windYBase1, 620);
      ctx.lineTo(-200 + windYBase1, 620);
      ctx.stroke();
    }

    // DRAW PLATFORMS
    platforms.forEach(plat => {
      // Don't draw broken cloud platforms that have disintegrated
      if (plat.broken && plat.breakTimer !== undefined && plat.breakTimer <= 0) return;

      ctx.save();
      // Drop shadow representation
      ctx.shadowColor = 'rgba(15, 23, 42, 0.1)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 6;

      // Platform styling based on Type
      if (plat.id === 'base') {
        // Base starting ground
        ctx.fillStyle = currentLevel.theme.groundColor;
        ctx.strokeStyle = '#065F46'; // Dark green border
        ctx.lineWidth = 5;
        // Rounded Ledge Rect draw routine
        roundRect(ctx, plat.x, plat.y, plat.width, plat.height, 16, true, true);
      } else if (plat.id === 'level-goal-temple') {
        // Super exciting Golden shrine level end summit!
        const summitGrad = ctx.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.height);
        summitGrad.addColorStop(0, '#FCD34D'); // Shiny gold
        summitGrad.addColorStop(1, '#D97706');
        ctx.fillStyle = summitGrad;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 6;
        roundRect(ctx, plat.x, plat.y, plat.width, plat.height, 14, true, true);

        // Draw Roman goal letters "FINISH"
        ctx.font = '700 24px "Fredoka", sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.3)';
        ctx.fillText('⭐ GOAL SUMMIT ⭐', plat.x + plat.width / 2, plat.y + 32);

        // Draw Banner "FREE PALESTINE 🇵🇸" waving in the sky with flag above!
        if (stateRef.current.levelGoalTriggered) {
          ctx.save();
          const centerX = plat.x + plat.width / 2;
          const baseY = plat.y - 120; // Float nicely above the summit temple
          
          // Draw flag flagpole
          ctx.strokeStyle = '#64748B';
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(centerX - 95, baseY + 45);
          ctx.lineTo(centerX - 95, baseY - 40);
          ctx.stroke();

          // Draw Golden ball on top of flagpole
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(centerX - 95, baseY - 41, 5, 0, Math.PI * 2);
          ctx.fill();

          // Draw the Palestinian Flag (90px wide, 54px high)
          const fx = centerX - 92;
          const fy = baseY - 35;
          const fw = 90;
          const fh = 54;
          
          // Black stripe (Top)
          ctx.fillStyle = '#000000';
          ctx.fillRect(fx, fy, fw, fh / 3);
          
          // White stripe (Middle)
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(fx, fy + fh / 3, fw, fh / 3);
          
          // Green stripe (Bottom)
          ctx.fillStyle = '#10B981'; // Green
          ctx.fillRect(fx, fy + (fh * 2) / 3, fw, fh / 3);
          
          // Red Triangle (Hoist side)
          ctx.fillStyle = '#EF4444'; // Red
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + fw / 3, fy + fh / 2);
          ctx.lineTo(fx, fy + fh);
          ctx.closePath();
          ctx.fill();

          // Sleek dark grey border around the flag
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 2;
          ctx.strokeRect(fx, fy, fw, fh);

          // GRAND FREE PALESTINE DISPLAY TEXT
          ctx.font = '800 28px "Space Grotesk", sans-serif';
          ctx.textAlign = 'left';
          ctx.fillStyle = '#10B981'; // Palestinian Emerald Green
          ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
          ctx.shadowBlur = 6;
          
          // Double fill for pristine contrast and high visual premium shine
          ctx.fillText('FREE PALESTINE 🇵🇸', fx + fw + 16, fy + fh / 2 + 10);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.8;
          ctx.strokeText('FREE PALESTINE 🇵🇸', fx + fw + 16, fy + fh / 2 + 10);
          
          // Cute subtext
          ctx.font = '600 13px "Space Grotesk", sans-serif';
          ctx.fillStyle = '#1E293B';
          ctx.textAlign = 'center';
          ctx.fillText('Summit Conquered • Freedom & Justice Forever', centerX, baseY + 68);

          ctx.restore();
        }
      } else {
        // Standard Platforms styling
        if (plat.type === 'normal') {
          ctx.fillStyle = currentLevel.theme.groundColor;
          ctx.strokeStyle = '#1F2937';
          ctx.lineWidth = 4;
          roundRect(ctx, plat.x, plat.y, plat.width, plat.height, 12, true, true);

          // Draw Grassy grass spikes decoration details
          ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
          ctx.fillRect(plat.x + 8, plat.y, plat.width - 16, 4);
        } else if (plat.type === 'moving') {
          ctx.fillStyle = '#FB923C'; // Sunny orange movement
          ctx.strokeStyle = '#1F2937';
          ctx.lineWidth = 4;
          roundRect(ctx, plat.x, plat.y, plat.width, plat.height, 12, true, true);

          // Draw tire tracks or arrow details on platform
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(plat.x + 15, plat.y + 9);
          ctx.lineTo(plat.x + 25, plat.y + 9);
          ctx.moveTo(plat.x + plat.width - 25, plat.y + 9);
          ctx.lineTo(plat.x + plat.width - 15, plat.y + 9);
          ctx.stroke();
        } else if (plat.type === 'bouncy') {
          // Yellow bouncing jelly springboard platform
          ctx.fillStyle = '#EAB308';
          ctx.strokeStyle = '#1F2937';
          ctx.lineWidth = 4;
          roundRect(ctx, plat.x, plat.y, plat.width, plat.height, 12, true, true);

          // Drawing Spring spiral
          ctx.fillStyle = '#EF4444'; // Red spring anchor coil
          ctx.beginPath();
          ctx.arc(plat.x + plat.width / 2, plat.y - 2, 12, 0, Math.PI, true);
          ctx.fill();
          ctx.stroke();
        } else if (plat.type === 'wave') {
          // Dynamic water wave!
          const wavePhase = (Date.now() * 0.003 + plat.y * 0.05) % (Math.PI * 2);
          const bounce = Math.sin(wavePhase) * 4;
          
          ctx.beginPath();
          ctx.moveTo(plat.x, plat.y + bounce);
          ctx.quadraticCurveTo(plat.x + plat.width / 4, plat.y - 10 + bounce, plat.x + plat.width / 2, plat.y + bounce);
          ctx.quadraticCurveTo(plat.x + plat.width * 0.75, plat.y + 10 + bounce, plat.x + plat.width, plat.y + bounce);
          ctx.lineTo(plat.x + plat.width, plat.y + plat.height + bounce);
          ctx.lineTo(plat.x, plat.y + plat.height + bounce);
          ctx.closePath();
          
          ctx.fillStyle = 'rgba(14, 165, 233, 0.85)'; // Ocean Blue
          ctx.fill();
          
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)'; // Foamy cyan outline top
          ctx.lineWidth = 3;
          ctx.stroke();

        } else if (plat.type === 'cloud') {
          // Semi transparent breakable pastel clouds
          const alphaFade = plat.breakTimer !== undefined ? Math.max(plat.breakTimer / 8, 0) : 1;
          ctx.fillStyle = `rgba(243, 244, 246, ${0.9 * alphaFade})`;
          ctx.strokeStyle = `rgba(156, 163, 175, ${alphaFade})`;
          ctx.lineWidth = 4;
          roundRect(ctx, plat.x, plat.y, plat.width, plat.height, 14, true, true);

          // Puff circles details
          ctx.fillStyle = `rgba(255, 255, 255, ${0.4 * alphaFade})`;
          ctx.beginPath();
          ctx.arc(plat.x + 20, plat.y + 3, 10, 0, Math.PI * 2);
          ctx.arc(plat.x + plat.width - 20, plat.y + 3, 10, 0, Math.PI * 2);
          ctx.fill();
        } else if (plat.type === 'ice') {
          // Shiny frictionless slide-ready ice platform
          ctx.fillStyle = '#90CDF4'; // Ice blue
          ctx.strokeStyle = '#2B6CB0';
          ctx.lineWidth = 4;
          roundRect(ctx, plat.x, plat.y, plat.width, plat.height, 12, true, true);

          // Shiny glare line across the ice
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(plat.x + 10, plat.y + 5);
          ctx.lineTo(plat.x + plat.width - 10, plat.y + 5);
          ctx.stroke();
        }
      }
      ctx.restore();
    });

    // DRAW COINS (Golden rotating star medallions)
    coins.forEach(coin => {
      if (coin.collected) return;

      const hoverY = Math.sin(Date.now() * 0.007 + coin.hoverOffset) * 4;

      ctx.save();
      ctx.translate(coin.x, coin.y + hoverY);

      // Gold Coin Outer Yellow circle
      ctx.fillStyle = '#F59E0B'; // Amber orange shadow
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, coin.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Golden inner glowing circle
      ctx.fillStyle = '#FBBF24'; // Golden core
      ctx.beginPath();
      ctx.arc(0, 0, coin.radius - 3, 0, Math.PI * 2);
      ctx.fill();

      // Dollar tag inside
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 12px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', 0, 0.5);

      ctx.restore();
    });

    // DRAW LIFE ITEMS (Pulsating Red/Rose Hearts)
    stateRef.current.lifeItems.forEach(life => {
      if (life.collected) return;

      const hoverY = Math.sin(Date.now() * 0.007 + life.hoverOffset) * 4;
      const pulse = 1 + Math.sin(Date.now() * 0.01) * 0.08; // smooth rhythmic heart pulse!

      ctx.save();
      ctx.translate(life.x, life.y + hoverY);
      ctx.scale(pulse, pulse);

      // Red Heart drawing path
      ctx.fillStyle = '#EF4444'; // Bright Crimson
      ctx.strokeStyle = '#991B1B'; // Deep dark red edge
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      // Draw a classic custom Bezier heart shape centered at (0,0)
      ctx.moveTo(0, -5);
      // Top left curve
      ctx.bezierCurveTo(-6, -11, -12, -7, -12, -1);
      // Bottom left point
      ctx.bezierCurveTo(-12, 5, -6, 11, 0, 15);
      // Bottom right point
      ctx.bezierCurveTo(6, 11, 12, 5, 12, -1);
      // Top right curve
      ctx.bezierCurveTo(12, -7, 6, -11, 0, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cute inner reflection sparkle
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.ellipse(-4, -4, 2.5, 1.5, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });

    // DRAW OBSTACLES (Vicious Spikes and funny slimes)
    obstacles.forEach(obs => {
      ctx.save();

      if (obs.type === 'spike') {
        // Render funny triangular wooden spiky barriers
        ctx.fillStyle = '#FDA4AF'; // Pink pastel core
        ctx.strokeStyle = '#E11D48'; // Angry red border
        ctx.lineWidth = 3;

        ctx.beginPath();
        // Drawing a collection of 3 spikes next to each other
        ctx.moveTo(obs.x, obs.y + obs.height);
        ctx.lineTo(obs.x + obs.width / 6, obs.y);
        ctx.lineTo(obs.x + obs.width / 3, obs.y + obs.height);

        ctx.lineTo(obs.x + obs.width / 2, obs.y);
        ctx.lineTo(obs.x + (obs.width * 2) / 3, obs.y + obs.height);

        ctx.lineTo(obs.x + (obs.width * 5) / 6, obs.y);
        ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Warning label inside spikes
        ctx.fillStyle = '#BE123C';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
      } else if (obs.type === 'patrol-slime') {
        // Mischievous patrol slime
        const squirmFactor = 1 + Math.sin(obs.animFrame || 0) * 0.12;

        ctx.translate(obs.x + obs.width / 2, obs.y + obs.height / 2);

        // Blob slime body styling
        ctx.fillStyle = '#F43F5E'; // Cute angry Rose slime
        ctx.strokeStyle = '#BE123C';
        ctx.lineWidth = 3.5;

        ctx.beginPath();
        // Draw squishy circle base
        ctx.ellipse(0, 5, (obs.width / 2) * squirmFactor, (obs.height / 2) / squirmFactor, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Angry yellow slanting slime eyes
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.arc(-7, 2, 4, 0, Math.PI * 2);
        ctx.arc(7, 2, 4, 0, Math.PI * 2);
        ctx.fill();

        // Eye pupils
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(-7, 2, 1.5, 0, Math.PI * 2);
        ctx.arc(7, 2, 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Tiny horns/antennae
        ctx.strokeStyle = '#BE123C';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-10, -5);
        ctx.quadraticCurveTo(-15, -12, -20, -8);
        ctx.stroke();
      } else if (obs.type === 'falling-rock') {
        const size = obs.width;
        
        ctx.translate(obs.x + size / 2, obs.y + size / 2);
        const rot = (obs.animFrame || 0) * 1.5;
        ctx.rotate(rot);

        // Flame trailing effect
        const flameGrad = ctx.createRadialGradient(0, -6, 2, 0, -10, 16);
        flameGrad.addColorStop(0, '#F59E0B'); // Orange edge
        flameGrad.addColorStop(0.5, '#EF4444'); // Hot red
        flameGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        
        ctx.fillStyle = flameGrad;
        ctx.beginPath();
        ctx.moveTo(-size / 2, 0);
        ctx.lineTo(0, -size * 1.3);
        ctx.lineTo(size / 2, 0);
        ctx.closePath();
        ctx.fill();

        // Jagged meteorite body
        ctx.fillStyle = '#4B5563'; // Iron rock
        ctx.strokeStyle = '#1F2937';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -size / 2);
        ctx.lineTo(size / 3 + Math.sin(rot) * 2, -size / 3);
        ctx.lineTo(size / 2, 0);
        ctx.lineTo(size / 3, size / 3);
        ctx.lineTo(0, size / 2 - Math.sin(rot) * 2);
        ctx.lineTo(-size / 3, size / 3);
        ctx.lineTo(-size / 2, 0);
        ctx.lineTo(-size / 3, -size / 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing magma cracks
        ctx.strokeStyle = '#F97316';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-size / 4, 0);
        ctx.lineTo(0, size / 6);
        ctx.lineTo(size / 4, -size / 6);
        ctx.stroke();
      } else if (obs.type === 'ghost') {
        ctx.translate(obs.x + obs.width / 2, obs.y + obs.height / 2);
        
        // Ghostly bobbing
        const floatAnim = Math.sin(obs.animFrame || 0);
        ctx.translate(0, floatAnim * 5);
        
        ctx.fillStyle = 'rgba(248, 250, 252, 0.85)'; // Spooky translucent white
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.9)'; // Ghostly silver outline
        ctx.lineWidth = 3;

        // Draw ghost body
        ctx.beginPath();
        ctx.arc(0, -10, 20, Math.PI, 0, false); // Head
        ctx.lineTo(20, 15); // Right side
        // Ghost tails (wavy baseline)
        ctx.lineTo(10, 20 + floatAnim * 3);
        ctx.lineTo(0, 15);
        ctx.lineTo(-10, 20 - floatAnim * 3);
        ctx.lineTo(-20, 15);
        ctx.lineTo(-20, -10); // Left side
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Hollow spooky eyes
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.ellipse(-7, -8, 3, 5, 0, 0, Math.PI * 2);
        ctx.ellipse(7, -8, 3, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Floating spooky aura
        ctx.fillStyle = 'rgba(147, 197, 253, 0.3)'; // Faint glowing blue behind it
        ctx.beginPath();
        ctx.arc(0, -5, 30, 0, Math.PI * 2, false);
        ctx.fill();
      }

      ctx.restore();
    });

    // DRAW PARTICLES
    particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // DRAW BULLETS (Beautiful plasma lasers)
    stateRef.current.bullets.forEach(b => {
      ctx.save();
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 8;
      
      const beamGrad = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, b.radius + 4);
      beamGrad.addColorStop(0, '#FFFFFF');
      beamGrad.addColorStop(0.3, b.color);
      beamGrad.addColorStop(1, 'transparent');
      
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // CINEMATIC DRASTIC ENDING SHADOW DIMMING VEIL COZY GLOW
    if (stateRef.current.petEndingActive) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)'; // Deep dark spotlight shroud
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Spotlight vignette glow centering around player
      const gradient = ctx.createRadialGradient(
        player.x, player.y, 20,
        player.x, player.y, 220
      );
      gradient.addColorStop(0, 'rgba(15, 23, 42, 0)');
      gradient.addColorStop(1, 'rgba(15, 23, 42, 0.55)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    // DRAW COCOS COMPANION PET IF EQUIPPED
    if (selectedPet && selectedPet.id !== 'none' && player) {
      const pet = stateRef.current.pet;
      ctx.save();
      
      // Floating offset bobbing
      const bobY = Math.sin(Date.now() * 0.0055) * 4.5;
      
      // Translate to pet coordinates
      ctx.translate(pet.x, pet.y + bobY);
      
      // Scale based on player direction
      ctx.scale(player.faceDirection, 1);
      
      // Squash/Stretch factor based on bounceTimer
      let sqX = 1;
      let sqY = 1;
      if (pet.bounceTimer > 0) {
        sqX = 1.2;
        sqY = 0.8;
      }
      ctx.scale(sqX, sqY);

      // Draw shadow circle underneath pet
      ctx.fillStyle = 'rgba(15, 23, 42, 0.15)';
      ctx.beginPath();
      ctx.ellipse(0, 16, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Draw Main Pet Shape Circle
      ctx.fillStyle = selectedPet.color;
      ctx.strokeStyle = selectedPet.borderColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Draw decorative pet details
      if (selectedPet.id === 'phoenix') {
        // Little golden crown/beak feathers
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.moveTo(-6, -13);
        ctx.lineTo(-4, -19);
        ctx.lineTo(0, -15);
        ctx.lineTo(4, -19);
        ctx.lineTo(6, -13);
        ctx.closePath();
        ctx.fill();

        // Little orange beak
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.moveTo(3, -2);
        ctx.lineTo(10, 0);
        ctx.lineTo(3, 2);
        ctx.closePath();
        ctx.fill();
      } else if (selectedPet.id === 'dragon') {
        // Little tiny spike horns
        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.moveTo(-9, -10);
        ctx.lineTo(-13, -17);
        ctx.lineTo(-4, -12);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        // Spiky tail
        ctx.moveTo(-13, 3);
        ctx.lineTo(-19, 8);
        ctx.lineTo(-11, 9);
        ctx.closePath();
        ctx.fill();
      } else if (selectedPet.id === 'cat') {
        // Cute pink triangular cat ears!
        ctx.fillStyle = selectedPet.borderColor;
        ctx.beginPath();
        ctx.moveTo(-11, -8);
        ctx.lineTo(-15, -17);
        ctx.lineTo(-4, -12);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(11, -8);
        ctx.lineTo(15, -17);
        ctx.lineTo(4, -12);
        ctx.closePath();
        ctx.fill();
        
        // Inner ears
        ctx.fillStyle = '#FDA4AF';
        ctx.beginPath();
        ctx.moveTo(-10, -9);
        ctx.lineTo(-13, -14);
        ctx.lineTo(-5, -11);
        ctx.closePath();
        ctx.fill();
      } else if (selectedPet.id === 'drone') {
        // High-tech neon antenna
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(0, -21);
        ctx.stroke();
        ctx.fillStyle = '#34D399';
        ctx.beginPath();
        ctx.arc(0, -21, 3, 0, Math.PI * 2);
        ctx.fill();

        // Visor glass
        ctx.fillStyle = 'rgba(16, 185, 129, 0.75)';
        ctx.fillRect(-8, -3, 16, 5);
      } else if (selectedPet.id === 'pup') {
        // Floppy cute puppy ears
        ctx.fillStyle = selectedPet.borderColor;
        ctx.beginPath();
        ctx.ellipse(-12, -2, 4, 7, Math.PI / 8, 0, Math.PI * 2);
        ctx.ellipse(12, -2, 4, 7, -Math.PI / 8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw expressive eyes
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(4, -3, 2.2, 0, Math.PI * 2);
      ctx.arc(11, -3, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Shiny glare points
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(4.5, -3.5, 0.75, 0, Math.PI * 2);
      ctx.arc(11.5, -3.5, 0.75, 0, Math.PI * 2);
      ctx.fill();

      // Cute blush cheeks
      ctx.fillStyle = 'rgba(244, 114, 182, 0.6)';
      ctx.beginPath();
      ctx.arc(2, 2, 2, 0, Math.PI * 2);
      ctx.arc(13, 2, 2, 0, Math.PI * 2);
      ctx.fill();

      // Cute smiley/meow mouth line
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(7.5, 0.5, 1.8, 0, Math.PI);
      ctx.stroke();

      ctx.restore();
    }

    // DRAW THE HERO CUSTOMIZED CHARACTER (Bouncy Orange or others)
    if (player) {
      ctx.save();

      // If invulnerable, blink character out occasionally (semi transparency)
      if (player.isInvulnerable && Math.floor(Date.now() / 60) % 2 === 0) {
        ctx.globalAlpha = 0.35;
      }

      // Smooth sprite position translations
      ctx.translate(player.x, player.y);
      ctx.rotate(player.rotation);

      if (currentLevel.isWaterSurfBonus) {
        // Draw hoverboard beneath player
        ctx.save();
        ctx.translate(0, player.height / 2 - 2); // Position at feet
        
        // Hoverboard shadow / water trail
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath();
        ctx.ellipse(-15, 8, 20, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Main Board
        ctx.fillStyle = selectedSkin.id === 'alien-ufo' ? '#10B981' : '#F43F5E'; // Red/green board
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 5, 26, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Board stripe highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-18, 5);
        ctx.lineTo(18, 5);
        ctx.stroke();

        ctx.restore();
      }

      if (currentLevel.isPlaneBonus) {
        // Draw Retro Fighter Jet Plane instead of characters!
        ctx.save();
        ctx.scale(player.faceDirection, 1);

        // Propeller spinner (animated rotation!)
        ctx.save();
        ctx.translate(22, 0);
        ctx.rotate(Date.now() * 0.08);
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -22);
        ctx.lineTo(0, 22);
        ctx.stroke();
        ctx.restore();

        // Left/Right wings (underneath body)
        ctx.fillStyle = '#EF4444'; // Red wings
        ctx.strokeStyle = '#991B1B';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(-3, 0, 8, 25, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Custom wings tips
        ctx.fillStyle = '#FCD34D';
        ctx.beginPath();
        ctx.arc(-3, -25, 4.5, 0, Math.PI * 2);
        ctx.arc(-3, 25, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Aircraft fuselage chassis body
        ctx.fillStyle = '#F1F5F9'; // Aluminium alloy white
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Pilot cockpit glass windshield bubble canopy
        ctx.fillStyle = 'rgba(147, 197, 253, 0.78)';
        ctx.strokeStyle = '#1D4ED8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(3, -4, 8, 5, -Math.PI / 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Tail vertical stabilizer fin
        ctx.fillStyle = '#EF4444';
        ctx.strokeStyle = '#991B1B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-15, -5);
        ctx.lineTo(-24, -18);
        ctx.lineTo(-14, -18);
        ctx.lineTo(-7, -5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Turbo propulsion exhausts!
        const flamePulse = 14 + Math.sin(Date.now() * 0.05) * 4;
        const fireGrad = ctx.createLinearGradient(-22, 0, -22 - flamePulse, 0);
        fireGrad.addColorStop(0, '#F59E0B');
        fireGrad.addColorStop(1, '#EF4444');
        ctx.fillStyle = fireGrad;
        ctx.beginPath();
        ctx.moveTo(-22, -4);
        ctx.quadraticCurveTo(-22 - flamePulse, 0, -22, 4);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
        ctx.restore();
        return;
      }

      // Draw dynamic Horse if in Rodeo Bonus level!
      if (currentLevel.isHorseBonus) {
        ctx.save();
        // Face the correct direction of player horizontal speed
        ctx.scale(player.faceDirection, 1);

        // Draw saddle first (under character)
        ctx.fillStyle = '#7C2D12'; // Dark leather brown
        ctx.strokeStyle = '#451A03';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 10, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Saddle blanket stirrup straps
        ctx.fillStyle = '#EF4444'; // Red stirrup strap
        ctx.fillRect(-4, 12, 2, 8);
        ctx.fillRect(2, 12, 2, 8);

        // Galloping legs
        ctx.fillStyle = '#78350F'; // Deep horse brown
        const legSwing = Math.sin(Date.now() * 0.016) * 16;
        
        // Front leg 1
        ctx.save();
        ctx.translate(14, 22);
        ctx.rotate(legSwing * Math.PI / 180);
        ctx.beginPath();
        ctx.ellipse(0, 5, 3, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        // Hoof
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(-3, 11, 6, 3);
        ctx.restore();

        // Front leg 2
        ctx.save();
        ctx.translate(9, 22);
        ctx.rotate(-legSwing * Math.PI / 180);
        ctx.fillStyle = '#5C2D12'; // slightly darker back leg
        ctx.beginPath();
        ctx.ellipse(0, 5, 3, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(-3, 11, 6, 3);
        ctx.restore();

        // Back leg 1
        ctx.save();
        ctx.translate(-14, 22);
        ctx.rotate(-legSwing * Math.PI / 180);
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.ellipse(0, 5, 3.5, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(-3, 12, 6, 3);
        ctx.restore();

        // Back leg 2
        ctx.save();
        ctx.translate(-10, 22);
        ctx.rotate(legSwing * Math.PI / 180);
        ctx.fillStyle = '#5C2D12';
        ctx.beginPath();
        ctx.ellipse(0, 5, 3.5, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(-3, 12, 6, 3);
        ctx.restore();

        // Horse Torso Body
        ctx.fillStyle = '#92400E'; // Horse chestnut brown
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 18, 25, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Neck
        ctx.beginPath();
        ctx.moveTo(14, 18);
        ctx.lineTo(24, 2);
        ctx.lineTo(31, 7);
        ctx.lineTo(20, 26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Head
        ctx.beginPath();
        ctx.ellipse(28, 2, 9, 6, -Math.PI / 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Cute muzzle snout
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.ellipse(33, 0, 4.5, 3.5, -Math.PI / 6, 0, Math.PI * 2);
        ctx.fill();

        // Mouth slash
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(32, 2);
        ctx.lineTo(35, 1);
        ctx.stroke();

        // Head reins/bridle
        ctx.strokeStyle = '#10B981'; // Green neon reins!
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(28, 2, 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(30, 3);
        ctx.quadraticCurveTo(12, 10, -3, 6); // connected to rider
        ctx.stroke();

        // Shiny Eye
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(26, -1, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(26, -1, 0.8, 0, Math.PI * 2);
        ctx.fill();

        // Horse Ears
        ctx.fillStyle = '#92400E';
        ctx.beginPath();
        ctx.ellipse(22, -6, 2, 4.5, -Math.PI / 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Wild Mane Hair
        ctx.fillStyle = '#451A03'; // Warm black/dark brown
        ctx.beginPath();
        ctx.moveTo(18, 1);
        ctx.lineTo(22, -10);
        ctx.lineTo(24, -2);
        ctx.lineTo(20, 8);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(14, 7);
        ctx.lineTo(17, -5);
        ctx.lineTo(19, 3);
        ctx.closePath();
        ctx.fill();

        // Tail (Flowing animation!)
        ctx.save();
        ctx.translate(-24, 15);
        ctx.rotate((Math.sin(Date.now() * 0.015) * 15) * Math.PI / 180);
        ctx.fillStyle = '#451A03';
        ctx.beginPath();
        ctx.ellipse(-6, 2, 4, 14, Math.PI / 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.restore();
      }

      // Character body dimensions with Active squashing factors
      const width = player.width * player.squashX;
      const height = player.height * player.squashY;

      if (selectedSkin.id === 'alien-ufo') {
        // Draw the sleek cosmic Cyber Alien UFO!
        ctx.save();
        
        // Anti-gravity bobbing motion
        const ufoBob = Math.sin(Date.now() / 150) * 2;
        ctx.translate(0, ufoBob);

        // 1. Draw glowing translucent flying disc neon tractor beams
        const engineGlow = 0.25 + Math.abs(Math.sin(Date.now() / 250)) * 0.35;
        const beamGrad = ctx.createLinearGradient(0, 5, 0, 32);
        beamGrad.addColorStop(0, `rgba(16, 185, 129, ${engineGlow * 0.8})`); // emerald green
        beamGrad.addColorStop(1, 'rgba(5, 150, 105, 0.0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-9, 5);
        ctx.lineTo(-20, 26);
        ctx.lineTo(20, 26);
        ctx.lineTo(9, 5);
        ctx.closePath();
        ctx.fill();

        // If shield powerup is active, draw the bubble around the saucer
        if (stateRef.current.shieldCount > 0) {
          ctx.strokeStyle = 'rgba(147, 197, 253, 0.75)'; // Light Blue 300
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, -3, 30, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(147, 197, 253, 0.08)';
          ctx.fill();
        }

        // 2. Draw glass dome windshield
        ctx.fillStyle = 'rgba(14, 165, 233, 0.4)'; // translucent Sky Blue
        ctx.strokeStyle = '#0284C7';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, -6, 16, Math.PI, 0); // top half bubble dome
        ctx.fill();
        ctx.stroke();

        // 3. Draw premium green alien pilot head inside
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.ellipse(0, -8, 8.5, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Cute alien antennas
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-3, -13);
        ctx.lineTo(-6, -18);
        ctx.moveTo(3, -13);
        ctx.lineTo(6, -18);
        ctx.stroke();
        ctx.fillStyle = '#FACC15'; // golden receiver nodes
        ctx.beginPath();
        ctx.arc(-6, -18, 2.2, 0, Math.PI * 2);
        ctx.arc(6, -18, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Expressive black almond-shaped cosmic alien eyes
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.ellipse(-3.2, -8.5, 2.8, 4.2, Math.PI / 10, 0, Math.PI * 2);
        ctx.ellipse(3.2, -8.5, 2.8, 4.2, -Math.PI / 10, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#FFFFFF'; // shiny gaze reflection
        ctx.beginPath();
        ctx.arc(-2.2, -9.5, 0.8, 0, Math.PI * 2);
        ctx.arc(4.2, -9.5, 0.8, 0, Math.PI * 2);
        ctx.fill();
        
        // Tiny cute alien smiling mouth
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, -5, 1.8, 0, Math.PI);
        ctx.stroke();

        // 4. Draw Saucer metallic body platter
        ctx.fillStyle = '#475569'; // slate grey
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 4, 25, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Draw inner ring details
        ctx.fillStyle = '#64748B';
        ctx.beginPath();
        ctx.ellipse(0, 4, 21, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Shifting glowing energy neon modules
        const flashLeft = Math.floor(Date.now() / 200) % 2 === 0;
        ctx.fillStyle = flashLeft ? '#EF4444' : '#FDE047'; // Alternating red & yellow neon lights
        ctx.beginPath();
        ctx.arc(-14, 5, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = !flashLeft ? '#EF4444' : '#FDE047';
        ctx.beginPath();
        ctx.arc(14, 5, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#10B981'; // center solid propulsion indicator
        ctx.beginPath();
        ctx.arc(0, 6.2, 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        ctx.restore();
      } else {
        // Draw Main Gelatinous Body
        ctx.fillStyle = selectedSkin.color;
        ctx.strokeStyle = selectedSkin.borderColor;
        ctx.lineWidth = 4;

        // Drop shadow underneath player
        ctx.shadowColor = 'rgba(15, 23, 42, 0.2)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 10;

        ctx.beginPath();
        // Rounded jelly dome ellipse or arching capsule
        ctx.ellipse(0, 0, width / 2, height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Undo shadow for facial features
        ctx.shadowColor = 'transparent';

        // Draw Shiny white Highlight (cartoon sheen)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.beginPath();
        ctx.ellipse(-width / 4, -height / 4, width / 8, height / 10, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();

        // If Shield powerup is currently active, draw magical glowing orb shield ring!
        if (stateRef.current.shieldCount > 0) {
          ctx.strokeStyle = 'rgba(147, 197, 253, 0.75)'; // Light Blue 300 glow
          ctx.lineWidth = 4;
          ctx.beginPath();
          const pulse = 12 + Math.sin(Date.now() * 0.01) * 3;
          ctx.arc(0, 0, (width / 2) + pulse, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = 'rgba(147, 197, 253, 0.12)';
          ctx.fill();
        }

        // Draw Big expressive circular Eyes
        const eyeOffset = 6 * player.faceDirection;
        const eyeSpacing = 10;

        if (stateRef.current.petEndingActive) {
          // Draw "X" for Left Eye
          ctx.strokeStyle = selectedSkin.eyeColor;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-eyeSpacing + eyeOffset - 4, -8);
          ctx.lineTo(-eyeSpacing + eyeOffset + 4, 0);
          ctx.moveTo(-eyeSpacing + eyeOffset + 4, -8);
          ctx.lineTo(-eyeSpacing + eyeOffset - 4, 0);
          ctx.stroke();

          // Draw "X" for Right Eye
          ctx.beginPath();
          ctx.moveTo(eyeSpacing + eyeOffset - 4, -8);
          ctx.lineTo(eyeSpacing + eyeOffset + 4, 0);
          ctx.moveTo(eyeSpacing + eyeOffset + 4, -8);
          ctx.lineTo(eyeSpacing + eyeOffset - 4, 0);
          ctx.stroke();

          // Cute blush pink cheeks
          ctx.fillStyle = 'rgba(244, 114, 182, 0.6)';
          ctx.beginPath();
          ctx.arc(-eyeSpacing - 4 + eyeOffset, 3, 3, 0, Math.PI * 2);
          ctx.arc(eyeSpacing + 4 + eyeOffset, 3, 3, 0, Math.PI * 2);
          ctx.fill();

          // Draw Squiggly/Sad mouth line
          ctx.strokeStyle = selectedSkin.eyeColor;
          ctx.lineWidth = 2.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(eyeOffset - 6, 3);
          ctx.bezierCurveTo(eyeOffset - 3, 0, eyeOffset + 3, 6, eyeOffset + 6, 3);
          ctx.stroke();
        } else {
          // Draw Left Eye
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(-eyeSpacing + eyeOffset, -4, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Draw Right Eye
          ctx.beginPath();
          ctx.arc(eyeSpacing + eyeOffset, -4, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Draw Pupils
          ctx.fillStyle = selectedSkin.eyeColor;
          ctx.beginPath();
          ctx.arc(-eyeSpacing + eyeOffset + (player.faceDirection * 2), -4, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(eyeSpacing + eyeOffset + (player.faceDirection * 2), -4, 3, 0, Math.PI * 2);
          ctx.fill();

          // Cute blush pink cheeks
          ctx.fillStyle = 'rgba(244, 114, 182, 0.6)';
          ctx.beginPath();
          ctx.arc(-eyeSpacing - 4 + eyeOffset, 3, 3, 0, Math.PI * 2);
          ctx.arc(eyeSpacing + 4 + eyeOffset, 3, 3, 0, Math.PI * 2);
          ctx.fill();

          // Draw Cute Smile Mouth
          ctx.strokeStyle = selectedSkin.eyeColor;
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          // Curve mouth upwards based on upward velocity
          const happyBend = player.vy < 0 ? 5 : 2;
          ctx.arc(eyeOffset, 2, 4, 0, Math.PI);
          ctx.stroke();
        }

        // Draw tiny matching feet at the bottom
        ctx.fillStyle = selectedSkin.borderColor;
        const footCycle = Math.sin(Date.now() * 0.015) * 4;
        // Left foot
        ctx.beginPath();
        ctx.ellipse(-9, (height / 2) - 2, 7, 4, -0.2, 0, Math.PI * 2);
        ctx.fill();
        // Right foot
        ctx.beginPath();
        ctx.ellipse(9, (height / 2) - 2, 7, 4, 0.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    // Render boiling lava layer if Volcano challenge is active
    if (currentLevel.isVolcanoBonus) {
      const lavaY = stateRef.current.lavaHeight;
      if (lavaY < CANVAS_HEIGHT + 50) {
        ctx.save();
        
        // 1. Draw glowing heat haze background mask
        const hazeGrad = ctx.createLinearGradient(0, lavaY - 60, 0, CANVAS_HEIGHT);
        hazeGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
        hazeGrad.addColorStop(0.3, 'rgba(239, 68, 68, 0.22)');
        hazeGrad.addColorStop(1, 'rgba(220, 38, 38, 0.5)');
        ctx.fillStyle = hazeGrad;
        ctx.fillRect(0, lavaY - 60, CANVAS_WIDTH, CANVAS_HEIGHT - (lavaY - 60));

        // 2. Draw animated lava surface waves (sine waves)
        ctx.beginPath();
        const waveFreq = 0.008;
        const waveSpeed = Date.now() * 0.004;
        const waveAmp = 7;
        ctx.moveTo(0, lavaY);
        for (let x = 0; x <= CANVAS_WIDTH; x += 10) {
          const dy = Math.sin(x * waveFreq + waveSpeed) * waveAmp;
          ctx.lineTo(x, lavaY + dy);
        }
        ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.lineTo(0, CANVAS_HEIGHT);
        ctx.closePath();

        // High intensity fiery lava gradient
        const lavaGrad = ctx.createLinearGradient(0, lavaY, 0, CANVAS_HEIGHT);
        lavaGrad.addColorStop(0, '#F97316'); // Bright neon orange top
        lavaGrad.addColorStop(0.2, '#EF4444'); // Hot red
        lavaGrad.addColorStop(0.7, '#991B1B'); // Dark bubbling magma crimson
        lavaGrad.addColorStop(1, '#450A0A'); // Near-black molten core
        ctx.fillStyle = lavaGrad;
        ctx.fill();

        // 3. Draw thin glowing yellow boiling crust lines on top of the lava
        ctx.strokeStyle = '#FDE047'; // Glowing yellow cracks
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(0, lavaY);
        for (let x = 0; x <= CANVAS_WIDTH; x += 15) {
          const dy = Math.sin(x * waveFreq + waveSpeed) * waveAmp - 2;
          ctx.lineTo(x, lavaY + dy);
        }
        ctx.stroke();

        // 4. Bubbling visual accents
        ctx.fillStyle = 'rgba(252, 211, 77, 0.7)'; // bubbling spots
        for (let i = 0; i < 6; i++) {
          const bx = ((Date.now() * 0.05 + i * 110) % (CANVAS_WIDTH - 40)) + 20;
          const by = lavaY + 15 + ((i * 13) % 40);
          const br = 4 + Math.sin(Date.now() * 0.006 + i) * 2.5;
          if (by < CANVAS_HEIGHT) {
            ctx.beginPath();
            ctx.arc(bx, by, br, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      }
    }

    // Render snowstorm blizzard flurries if Snow challenge is active
    if (currentLevel.isSnowBonus && stateRef.current.snowflakes) {
      ctx.save();
      
      // Draw snowy blizzard screen overlay during high gales
      const stormActive = stateRef.current.snowstormTimer < 180;
      if (stormActive) {
        // Soft white wind overlay across the screen
        const windGrad = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, 0);
        windGrad.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
        windGrad.addColorStop(0.5, 'rgba(241, 245, 249, 0.15)');
        windGrad.addColorStop(1, 'rgba(255, 255, 255, 0.03)');
        ctx.fillStyle = windGrad;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Gale text warning indicator
        ctx.font = '900 12px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(239, 68, 68, 0.8)';
        ctx.textAlign = 'center';
        ctx.fillText('⚠️ WARNING: BLIZZARD GALE ACTIVE!', CANVAS_WIDTH / 2, 45);
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = '#FFFFFF';
      ctx.shadowBlur = 4;

      // Draw all interactive snowflakes
      stateRef.current.snowflakes.forEach(flake => {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }

    // DRAW COMPANION PET SPEECH BALLOONS AND OVERLAYS FOR THE PET ENDING SCENE
    if (stateRef.current.petEndingActive && selectedPet && selectedPet.id !== 'none') {
      const pet = stateRef.current.pet;
      const player = stateRef.current.player;
      if (pet && player) {
        ctx.save();
        
        // Define bubble text based on pet category
        let bubbleText = "Nooo... wake up! 😭";
        let subText = "Your beloved buddy is trying to protect you!";
        
        switch (selectedPet.id) {
          case 'phoenix':
            bubbleText = "Please wake up...! 😭 Caw!";
            subText = "Your Sun Phoenix fans you with warm golden embers!";
            break;
          case 'dragon':
            bubbleText = "Rrwarrr... Don't leave me! 🥺";
            subText = "Your Blaze Dragon cries tiny teary fire sparks!";
            break;
          case 'cat':
            bubbleText = "Meowww... Wake up! Lick lick! 🐱❤️";
            subText = "Your Mochi Cat is licking your face with soft comfort!";
            break;
          case 'drone':
            bubbleText = "BEEP! RECOVER SYSTEM... 🤖📶";
            subText = "Your Quantum Drone pulses heart-beat recovery rays!";
            break;
          case 'pup':
            bubbleText = "Woof! Play with me! Lick lick! 🐶🐾";
            subText = "Your Chippie Pup licks your cheeks with high spirits!";
            break;
        }

        // 1. DRAW SPEECH BUBBLE ABOVE PET
        const bx = pet.x;
        const by = pet.y - 45;
        
        ctx.font = '800 13px "Space Grotesk", sans-serif';
        const textWidth = ctx.measureText(bubbleText).width;
        const padX = 14;
        const padY = 9;
        const bw = textWidth + padX * 2;
        const bh = 30;
        
        // Bubble rounded rectangle background
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = selectedPet.borderColor;
        ctx.lineWidth = 3;
        roundRect(ctx, bx - bw / 2, by - bh, bw, bh, 10, true, true);
        
        // Draw the little arrow indicating speaker
        ctx.beginPath();
        ctx.moveTo(bx - 6, by);
        ctx.lineTo(bx, by + 8);
        ctx.lineTo(bx + 6, by);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.stroke();
        
        // Re-draw little arrow top line to blend into bubble border
        ctx.beginPath();
        ctx.moveTo(bx - 5, by);
        ctx.lineTo(bx + 5, by);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.stroke();
        
        // Write text
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1E293B';
        ctx.font = '800 13.5px "Space Grotesk", sans-serif';
        ctx.fillText(bubbleText, bx, by - bh / 2 + 1.5);
        
        // 2. DRAW THEATRICAL OVERLAY BOTTOM TEXT
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 8;
        
        // Draw dramatic "STAY GOLDEN..." or cinematic caption at center-top or center-bottom
        ctx.font = '800 22px "Space Grotesk", sans-serif';
        ctx.fillStyle = '#F59E0B'; // Soft amber
        ctx.textAlign = 'center';
        ctx.fillText("💔 COMPANION LOYALTY 💔", CANVAS_WIDTH / 2, 180);
        
        ctx.font = '500 15px "Space Grotesk", sans-serif';
        ctx.fillStyle = '#E2E8F0'; // light slate
        ctx.fillText(subText, CANVAS_WIDTH / 2, 215);
        
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#94A3B8';
        const progressCount = Math.floor((stateRef.current.petEndingTimer / 220) * 100);
        ctx.fillText(`PREPARING SUMMARY STATUS: ${Math.min(100, progressCount)}%`, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 40);

        ctx.restore();
      }
    }
  };

  // Helper helper: Rounded corners drawing utility
  const roundRect = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
    fill = true,
    stroke = false
  ) => {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height - radius);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  };

  // Human touch joystick interactions
  const handleJoystickTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    const touch = e.touches[0];
    joystickRef.current = {
      startX: touch.clientX,
      startY: touch.clientY
    };
    setJoystickActive(true);
  };

  const handleJoystickTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!joystickRef.current) return;
    e.preventDefault();
    const touch = e.touches[0];
    const dx = touch.clientX - joystickRef.current.startX;
    const dy = touch.clientY - joystickRef.current.startY;
    
    const maxDist = 45;
    const dist = Math.sqrt(dx * dx + dy * dy);
    let stickX = dx;
    let stickY = dy;
    
    if (dist > maxDist) {
      stickX = (dx / dist) * maxDist;
      stickY = (dy / dist) * maxDist;
    }
    
    setJoystickPos({ x: stickX, y: stickY });
    
    // Set dynamic joystick values for smooth analog calculations
    stateRef.current.joystickValueX = stickX / maxDist;
    stateRef.current.joystickValueY = stickY / maxDist;

    // Joystick deadzone and left/right keys activation as fallback
    const deadzone = 12;
    if (stickX < -deadzone) {
      stateRef.current.keys.left = true;
      stateRef.current.keys.right = false;
    } else if (stickX > deadzone) {
      stateRef.current.keys.right = true;
      stateRef.current.keys.left = false;
    } else {
      stateRef.current.keys.left = false;
      stateRef.current.keys.right = false;
    }
  };

  const handleJoystickTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    setJoystickActive(false);
    setJoystickPos({ x: 0, y: 0 });
    joystickRef.current = null;
    stateRef.current.keys.left = false;
    stateRef.current.keys.right = false;
    stateRef.current.joystickValueX = 0;
    stateRef.current.joystickValueY = 0;
  };

  const handleJumpPress = (e: React.TouchEvent<HTMLButtonElement> | React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    stateRef.current.keys.space = true;
  };

  const handleJumpRelease = (e: React.TouchEvent<HTMLButtonElement> | React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    stateRef.current.keys.space = false;
  };

  return (
    <div 
      className="relative w-full h-full flex flex-col justify-center items-center overflow-hidden" 
      ref={containerRef}
      style={{
        background: `linear-gradient(to bottom, ${currentLevel.theme.skyTop}, ${currentLevel.theme.skyBottom})`
      }}
    >
      {/* Fit bounds container ensuring no DOM bleed */}
      <div
        className="relative flex justify-center items-center select-none"
        style={{
          width: `${CANVAS_WIDTH * scaleX}px`,
          height: `${CANVAS_HEIGHT * scaleY}px`,
          transition: 'width 0.1s ease-out, height 0.1s ease-out',
        }}
      >
        {/* Dynamic scaled canvas wrapper (borderless, shadows-free for seamless edge-to-edge) */}
        <div
          className="relative bg-transparent overflow-hidden"
          style={{
            width: `${CANVAS_WIDTH}px`,
            height: `${CANVAS_HEIGHT}px`,
            transform: `scale(${scaleX}, ${scaleY})`,
            transformOrigin: 'top left',
            position: 'absolute',
            top: 0,
            left: 0,
          }}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="block select-none touch-none"
          />

          {/* HUD Overlay inside the Aspect Ratio locked box for high-fidelity immersion */}
          <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start pointer-events-none z-10">
            <div className="flex gap-4 items-center">
              {onQuit && (
                <button
                  onClick={onQuit}
                  className="bg-rose-500 hover:bg-rose-600 border-b-4 border-rose-700 active:border-b-0 text-white font-black text-sm rounded-2xl p-2.5 px-4 shadow-lg active:translate-y-[2px] pointer-events-auto flex items-center gap-1.5 transition touch-none text-xs"
                  title="Return to Menu"
                >
                  🚪 Exit
                </button>
              )}
              <button
                onClick={() => setIsTipOpen(true)}
                className="bg-amber-400 hover:bg-amber-500 border-b-4 border-amber-600 active:border-b-0 text-amber-950 font-black text-sm rounded-2xl p-2.5 px-4 shadow-lg active:translate-y-[2px] pointer-events-auto flex items-center gap-1.5 transition touch-none text-xs"
                title="Double Jump Guide"
              >
                💡 Guide
              </button>
              <div className="bg-white/90 backdrop-blur-md rounded-2xl px-4 py-1.5 shadow-md flex flex-col border border-white/20 pointer-events-auto">
                <span className="text-[9px] font-bold text-sky-500 uppercase tracking-widest leading-none">Level</span>
                <span className="text-sm font-black text-slate-700 mt-0.5">{currentLevel.title.split(': ')[1]}</span>
              </div>
              <div className="bg-white/90 backdrop-blur-md rounded-2xl px-4 py-1.5 shadow-md flex flex-col border border-white/20 pointer-events-auto">
                <span className="text-[9px] font-bold text-sky-500 uppercase tracking-widest leading-none">Score</span>
                <span className="text-sm font-black text-slate-700 mt-0.5">{hudScore.toLocaleString()}</span>
              </div>
              <div className="bg-white/90 backdrop-blur-md rounded-2xl px-4 py-1.5 shadow-md flex flex-col border border-white/20 pointer-events-auto">
                <span className="text-[9px] font-bold text-rose-500 uppercase tracking-widest leading-none">Lives</span>
                <span className="text-sm font-black text-rose-600 mt-0.5 flex gap-1 select-none">
                  {Array.from({ length: Math.max(3, hudLives) }).map((_, i) => (
                    <span
                      key={i}
                      className={`transition-all duration-300 transform inline-block text-xs ${
                        i < hudLives ? "scale-100 opacity-100 animate-pulse" : "scale-75 opacity-20"
                      }`}
                    >
                      ❤️
                    </span>
                  ))}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pointer-events-auto">
              {/* Active Shields status indicator */}
              {hudShields > 0 && (
                <div className="bg-blue-100/90 backdrop-blur-md rounded-full px-3 py-1.5 border border-white/25 shadow-sm flex items-center">
                  <span className="text-blue-500 font-black text-sm mr-1">🛡️</span>
                  <span className="text-xs font-bold text-blue-800">Shield</span>
                </div>
              )}

              <div className="bg-amber-100/90 backdrop-blur-md rounded-full p-1 pr-4 border border-white/25 shadow-sm flex items-center">
                <div className="w-6 h-6 bg-amber-400 rounded-full border-2 border-white flex items-center justify-center text-white font-heavy text-xs shadow-sm">
                  $
                </div>
                <span className="ml-1.5 text-xs font-extrabold text-amber-800">x{hudCoins}</span>
              </div>
            </div>
          </div>

          {/* BOTTOM STAGE PROGRESS SLIDER overlay */}
          <div className="absolute bottom-6 left-6 pointer-events-none z-10 flex flex-col gap-1.5">
            <div className="w-40 h-2 bg-slate-900/15 backdrop-blur rounded-full overflow-hidden border border-white/30 pointer-events-auto">
              <div
                className="h-full bg-emerald-400 transition-all duration-100 rounded-full"
                style={{ width: `${hudProgress}%` }}
              />
            </div>
            <span className="text-slate-800 text-[9px] font-black uppercase tracking-wider bg-white/50 backdrop-blur px-2 py-0.5 rounded-full self-start pointer-events-auto">
              Progress: {hudProgress}%
            </span>
          </div>

          {/* Wind blowing animation arrow indicator */}
          {currentLevel.hasWind && (
            <div className="absolute top-20 left-12 bg-emerald-100/90 border border-emerald-200 shadow-sm rounded-2xl p-1.5 px-3 text-[10px] font-bold text-emerald-800 flex items-center gap-1 animate-bounce">
              💨 Wind Blowing Right &mdash;&gt;
            </div>
          )}

          {/* ACADEMY GUIDE SYSTEM OVERLAY: Double Jump tutorial pop-up */}
          {isTipOpen && (
            <div className="absolute inset-0 bg-slate-900/75 backdrop-blur-md z-[100] flex items-center justify-center p-6 animate-fadeIn pointer-events-auto">
              <div className="bg-white/95 backdrop-blur-xl rounded-3xl border-4 border-amber-300 max-w-sm w-full p-6 shadow-2xl flex flex-col items-center text-center select-none transform scale-95 md:scale-100 transition-all duration-300 animate-scaleIn">
                <div className="w-16 h-16 bg-gradient-to-tr from-amber-400 to-yellow-300 rounded-2xl flex items-center justify-center text-3xl mb-4 shadow-lg shadow-amber-300/30 transform rotate-12">
                  ✨
                </div>
                <h3 className="text-xl font-black text-slate-800 tracking-tight leading-none mb-1">
                  Double Jump Technique! 🎓
                </h3>
                <p className="text-[10px] text-amber-500 font-extrabold uppercase tracking-wider mb-4">
                  Sunny Jumper Academy Tip
                </p>

                <div className="bg-slate-50/80 border border-slate-100/50 p-4 rounded-2xl w-full text-left space-y-3 mb-5">
                  <p className="text-xs text-slate-600 font-bold leading-relaxed">
                    Need extra height to reach high-altitude moving logs, spring coils, or dodge spikes?
                  </p>
                  
                  <div className="flex gap-2.5 items-start">
                    <div className="bg-amber-400 text-amber-950 font-black rounded-lg px-2 py-0.5 text-[9px] uppercase tracking-wider mt-0.5 shrink-0">
                      Step 1
                    </div>
                    <p className="text-xs text-slate-500 font-medium leading-normal">
                      Press <span className="bg-slate-200/80 px-1.5 py-0.5 rounded text-slate-700 font-mono text-[10px] border border-slate-300">Space</span> or <span className="bg-slate-200/80 px-1.5 py-0.5 rounded text-slate-700 font-mono text-[10px] border border-slate-300">Up ▲</span>, or tap the green <span className="font-extrabold text-emerald-600">▲ Button</span>.
                    </p>
                  </div>
                  
                  <div className="flex gap-2.5 items-start">
                    <div className="bg-emerald-500 text-white font-black rounded-lg px-2 py-0.5 text-[9px] uppercase tracking-wider mt-0.5 shrink-0">
                      Step 2
                    </div>
                    <p className="text-xs text-slate-500 font-medium leading-normal">
                      While <span className="font-extrabold text-amber-500">mid-air</span>, trigger the jump input **again** to gain a massive physics boost!
                    </p>
                  </div>

                  <div className="bg-amber-50/60 rounded-xl p-3 border border-amber-100/70 flex gap-2.5 items-start">
                    <span className="text-sm shrink-0">💡</span>
                    <p className="text-[10px] text-amber-900 font-semibold leading-normal">
                      <strong>Pro Jumper Secret:</strong> Double jumps reset your vertical velocity downwards, letting you dodge hazard borders easily.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setIsTipOpen(false);
                    // Standard persist key
                    localStorage.setItem('sunny_jump_seen_double_jump_tip_v3', 'true');
                  }}
                  className="w-full bg-emerald-500 hover:bg-emerald-600 border-b-4 border-emerald-700 active:border-b-0 active:translate-y-[2px] text-white font-black text-sm py-3 px-5 rounded-2xl shadow-lg shadow-emerald-400/20 transition-all hover:scale-[1.02] flex items-center justify-center gap-2"
                >
                  I'm Ready to Bounce! 🚀
                </button>

                <div 
                  className="mt-3.5 flex items-center gap-2 text-[10px] text-slate-400 font-bold hover:text-slate-600 select-none cursor-pointer"
                  onClick={() => {
                    const currentVal = localStorage.getItem('sunny_jump_seen_double_jump_tip_v3') === 'true';
                    if (currentVal) {
                      localStorage.removeItem('sunny_jump_seen_double_jump_tip_v3');
                    } else {
                      localStorage.setItem('sunny_jump_seen_double_jump_tip_v3', 'true');
                    }
                    // Forcing re-render
                    setIsTipOpen(isTipOpen);
                  }}
                >
                  <input 
                    type="checkbox" 
                    id="dontShowAgain" 
                    checked={localStorage.getItem('sunny_jump_seen_double_jump_tip_v3') === 'true'} 
                    onChange={(e) => {
                      if (e.target.checked) {
                        localStorage.setItem('sunny_jump_seen_double_jump_tip_v3', 'true');
                      } else {
                        localStorage.removeItem('sunny_jump_seen_double_jump_tip_v3');
                      }
                    }}
                    className="rounded border-slate-300 text-emerald-500 focus:ring-emerald-400 cursor-pointer w-3.5 h-3.5"
                  />
                  <label htmlFor="dontShowAgain" className="cursor-pointer">Don't show this tip automatically on level start</label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ERGONOMIC TRANSPARENT JOYSTICK OVERLAY FLOATING FIXED TO PHYSICAL PHONE BOTTOM CORNERS */}
      {!playerNumber && (
        <>
          {/* Virtual Joystick stick container bottom-left overlay, faded by default to optimize view */}
          <div 
            className="absolute bottom-6 left-6 z-50 flex flex-col items-center select-none opacity-35 active:opacity-95 hover:opacity-80 transition-opacity duration-300"
            style={{ touchAction: 'none' }}
          >
            <div
              onTouchStart={handleJoystickTouchStart}
              onTouchMove={handleJoystickTouchMove}
              onTouchEnd={handleJoystickTouchEnd}
              className="w-28 h-28 bg-white/10 active:bg-white/20 border border-white/20 active:border-white/40 rounded-full flex items-center justify-center relative touch-none shadow-xl backdrop-blur-[2px]"
            >
              <div className="w-8 h-8 border border-white/10 rounded-full" />
              <div
                className="w-10 h-10 bg-white/70 active:bg-white/90 border border-white/40 rounded-full absolute shadow-2xl flex items-center justify-center pointer-events-none transition-transform duration-75"
                style={{
                  transform: `translate(${joystickPos.x}px, ${joystickPos.y}px)`,
                  boxShadow: '0 4px 10px rgba(0,0,0,0.3)'
                }}
              >
                <span className="text-[10px] font-black text-slate-800 opacity-60">◀ ▶</span>
              </div>
            </div>
          </div>

          {/* Virtual Jump Button bottom-right, faded by default */}
          <div 
            className="absolute bottom-6 right-6 z-50 flex items-center select-none opacity-40 active:opacity-95 hover:opacity-85 transition-opacity duration-300"
            style={{ touchAction: 'none' }}
          >
            <button
              onTouchStart={handleJumpPress}
              onTouchEnd={handleJumpRelease}
              onMouseDown={handleJumpPress}
              onMouseUp={handleJumpRelease}
              className="w-16 h-16 bg-emerald-500/15 active:bg-emerald-500/50 hover:bg-emerald-500/35 text-white font-heavy text-xl border border-white/20 active:border-white/40 rounded-full flex items-center justify-center shadow-xl backdrop-blur-[2px] touch-none transform active:scale-95 transition-all select-none"
            >
              ▲
            </button>
          </div>
        </>
      )}
    </div>
  );
};
