import React, { useState, useEffect } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { SkinsShop } from './components/SkinsShop';
import { SKINS_LIST as baseSkins, LEVELS_LIST as baseLevels, PETS_LIST as basePets } from './data/gameData';
import { Skin, LevelConfig, Pet } from './types';
import { UserProfileModal, PRESET_AVATARS } from './components/UserProfile';
import { AnimatePresence } from 'motion/react';
import {
  setMuted,
  getMuted,
  playJumpSound,
  playLevelUpSound,
  playSpringSound,
  playHitSound
} from './utils/audio';
import {
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
  Sparkles,
  Shield,
  Coins,
  Trophy,
  Award,
  BookOpen,
  ArrowRight,
  Home,
  ChevronRight,
  Flame,
  HelpCircle,
  Menu
} from 'lucide-react';

export default function App() {
  // Navigation Screens list: 'menu' | 'playing' | 'shop' | 'level-select' | 'game-over' | 'level-complete' | 'instructions'
  const [currentScreen, setCurrentScreen] = useState<'menu' | 'playing' | 'shop' | 'level-select' | 'game-over' | 'level-complete' | 'instructions'>('menu');

  const [isLoading, setIsLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingText, setLoadingText] = useState('Inflating bouncy bubbles...');

  useEffect(() => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.floor(Math.random() * 8) + 4;
      if (progress >= 100) {
        progress = 100;
        setLoadingProgress(100);
        setLoadingText('Ready to Bounce! 🫧');
        clearInterval(interval);
        setTimeout(() => {
          setIsLoading(false);
        }, 400);
      } else {
        setLoadingProgress(progress);
        if (progress < 25) {
          setLoadingText('Soapy bubble science... 🫧');
        } else if (progress < 50) {
          setLoadingText('Calibrating trampolines and spring boards... 🎚️');
        } else if (progress < 75) {
          setLoadingText('Fending off pink-monsters... 👾');
        } else {
          setLoadingText('Wrapping physics borders... ✨');
        }
      }
    }, 80);

    return () => clearInterval(interval);
  }, []);

  // Persistence State variables (using localStorage where appropriate)
  const [totalCoins, setTotalCoins] = useState<number>(() => {
    const saved = localStorage.getItem('sunny_jump_coins_v2');
    return saved ? parseInt(saved, 10) : 0;
  });

  const [highScore, setHighScore] = useState<number>(() => {
    const saved = localStorage.getItem('sunny_jump_highscore_v2');
    return saved ? parseInt(saved, 10) : 0;
  });

  const [unlockedLevelId, setUnlockedLevelId] = useState<number>(() => {
    const saved = localStorage.getItem('sunny_jump_unlocked_level');
    return saved ? parseInt(saved, 10) : 1;
  });

  const [purchasedSkinIds, setPurchasedSkinIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('sunny_jump_purchased_skins');
    return saved ? JSON.parse(saved) : ['bubbly'];
  });

  const [selectedSkinId, setSelectedSkinId] = useState<string>(() => {
    const saved = localStorage.getItem('sunny_jump_selected_skin');
    return saved && ['bubbly', 'slimey', 'berry', 'goldy', 'shadow', 'cute-pig', 'sky-dreamer', 'fire-fury', 'alien-bubble', 'neon-star'].includes(saved) ? saved : 'bubbly';
  });

  const [purchasedPetIds, setPurchasedPetIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sunny_jump_purchased_pets');
      return saved ? JSON.parse(saved) : ['none'];
    } catch {
      return ['none'];
    }
  });

  const [selectedPetId, setSelectedPetId] = useState<string>(() => {
    const saved = localStorage.getItem('sunny_jump_selected_pet');
    return saved ? saved : 'none';
  });

  const [muted, setMutedState] = useState<boolean>(() => {
    return getMuted();
  });

  // User Profile Customization State
  const [userName, setUserName] = useState<string>(() => {
    const saved = localStorage.getItem('sunny_jump_user_name');
    return saved || 'Bouncy Cadet';
  });

  const [userAvatarId, setUserAvatarId] = useState<string>(() => {
    const saved = localStorage.getItem('sunny_jump_user_avatar_id');
    return saved || 'astronaut';
  });

  const [userCustomAvatar, setUserCustomAvatar] = useState<string | null>(() => {
    return localStorage.getItem('sunny_jump_user_custom_avatar');
  });

  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);

  const handleProfileUpdate = (name: string, avatarId: string, customAvatarUrl: string | null) => {
    setUserName(name);
    setUserAvatarId(avatarId);
    setUserCustomAvatar(customAvatarUrl);
    localStorage.setItem('sunny_jump_user_name', name);
    localStorage.setItem('sunny_jump_user_avatar_id', avatarId);
    if (customAvatarUrl) {
      localStorage.setItem('sunny_jump_user_custom_avatar', customAvatarUrl);
    } else {
      localStorage.removeItem('sunny_jump_user_custom_avatar');
    }
  };

  // Level & active game score records during single session play
  const [activeLevelIdx, setActiveLevelIdx] = useState<number>(0);
  const [activeScore, setActiveScore] = useState<number>(0);
  const [stageCoinsCollected, setStageCoinsCollected] = useState<number>(0);

  // Buffer powerups bought before starting level
  const [hasShieldUpgrade, setHasShieldUpgrade] = useState<boolean>(false);
  const [scoreMultiplier, setScoreMultiplier] = useState<number>(1);

  // Sync mute state with Web Audio synthesizers
  const toggleMute = () => {
    const nextMute = !muted;
    setMutedState(nextMute);
    setMuted(nextMute);
  };

  // Synchronize coins state to localStorage on modifications
  useEffect(() => {
    localStorage.setItem('sunny_jump_coins_v2', totalCoins.toString());
  }, [totalCoins]);

  // Sync Purchased skins list
  useEffect(() => {
    localStorage.setItem('sunny_jump_purchased_skins', JSON.stringify(purchasedSkinIds));
  }, [purchasedSkinIds]);

  // Sync active Selected Skin
  useEffect(() => {
    localStorage.setItem('sunny_jump_selected_skin', selectedSkinId);
  }, [selectedSkinId]);

  // Sync Purchased pets list
  useEffect(() => {
    localStorage.setItem('sunny_jump_purchased_pets', JSON.stringify(purchasedPetIds));
  }, [purchasedPetIds]);

  // Sync active Selected Pet
  useEffect(() => {
    localStorage.setItem('sunny_jump_selected_pet', selectedPetId);
  }, [selectedPetId]);

  // Calculate unlock statuses statically from state arrays
  const skins: Skin[] = baseSkins.map(skin => ({
    ...skin,
    unlocked: purchasedSkinIds.includes(skin.id)
  }));

  const pets: Pet[] = basePets.map(pet => ({
    ...pet,
    unlocked: purchasedPetIds.includes(pet.id)
  }));

  const selectedSkin = skins.find(s => s.id === selectedSkinId) || skins[0];
  const selectedPet = pets.find(p => p.id === selectedPetId) || pets[0];
  const activeLevel = baseLevels[activeLevelIdx] || baseLevels[0];

  // Action: Buy skin handler
  const handleBuySkin = (skinId: string, cost: number) => {
    if (totalCoins >= cost && !purchasedSkinIds.includes(skinId)) {
      setTotalCoins(prev => prev - cost);
      setPurchasedSkinIds(prev => [...prev, skinId]);
      setSelectedSkinId(skinId);
      playSpringSound();
    } else {
      playHitSound();
    }
  };

  const handleBuyPet = (petId: string, cost: number) => {
    if (totalCoins >= cost && !purchasedPetIds.includes(petId)) {
      setTotalCoins(prev => prev - cost);
      setPurchasedPetIds(prev => [...prev, petId]);
      setSelectedPetId(petId);
      playSpringSound();
    } else {
      playHitSound();
    }
  };

  const handleSelectPet = (petId: string) => {
    setSelectedPetId(petId);
  };

  // Action: Select Equipped skin
  const handleSelectSkin = (skinId: string) => {
    setSelectedSkinId(skinId);
    playSpringSound();
  };

  // Action: Buy powerup helpers
  const buyShieldPowerup = () => {
    if (totalCoins >= 15 && !hasShieldUpgrade) {
      setTotalCoins(prev => prev - 15);
      setHasShieldUpgrade(true);
      playSpringSound();
    } else {
      playHitSound();
    }
  };

  const buyMultiplierPowerup = () => {
    if (totalCoins >= 25 && scoreMultiplier === 1) {
      setTotalCoins(prev => prev - 25);
      setScoreMultiplier(2);
      playSpringSound();
    } else {
      playHitSound();
    }
  };

  // Game canvas action triggers
  const handleCoinsCollected = (amount: number) => {
    setTotalCoins(prev => prev + amount);
  };

  const handleScoreUpdate = (score: number) => {
    setActiveScore(score);
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('sunny_jump_highscore_v2', score.toString());
    }
  };

  const handleGameOver = () => {
    setCurrentScreen('game-over');
  };

  const handleLevelComplete = (coinsCollected: number) => {
    setStageCoinsCollected(coinsCollected);
    // Unlock next level if currently finishable
    if (activeLevelIdx + 1 < baseLevels.length) {
      const nextLvlId = baseLevels[activeLevelIdx + 1].id;
      if (nextLvlId > unlockedLevelId) {
        setUnlockedLevelId(nextLvlId);
        localStorage.setItem('sunny_jump_unlocked_level', nextLvlId.toString());
      }
    }

    // Achievement: Unlock Alien UFO skin upon completing Volcanic Eruption bonus stage!
    if (activeLevel.isVolcanoBonus && !purchasedSkinIds.includes('alien-ufo')) {
      const updatedSkins = [...purchasedSkinIds, 'alien-ufo'];
      setPurchasedSkinIds(updatedSkins);
      localStorage.setItem('sunny_jump_purchased_skins', JSON.stringify(updatedSkins));
    }

    setCurrentScreen('level-complete');
  };

  const startLevel = (index: number) => {
    setActiveLevelIdx(index);
    setActiveScore(0);
    setStageCoinsCollected(0);

    setCurrentScreen('playing');
    playSpringSound();
  };

  // Back to Main Hub triggers
  const quitToMenu = () => {
    setCurrentScreen('menu');
    setHasShieldUpgrade(false);
    setScoreMultiplier(1);
    playSpringSound();
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-gradient-to-b from-sky-400 via-sky-300 to-sky-500 z-[999] flex flex-col items-center justify-center p-6 select-none font-sans overflow-hidden">
        {/* Animated background bubbles */}
        <div className="absolute inset-0 pointer-events-none opacity-25 z-0">
          <div className="absolute w-32 h-32 bg-white/20 rounded-full -top-12 -left-12 animate-pulse" />
          <div className="absolute w-48 h-48 bg-white/20 rounded-full bottom-12 -right-12 animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute w-20 h-20 bg-white/25 rounded-full top-1/4 right-1/4 animate-bounce" style={{ animationDuration: '3s' }} />
          <div className="absolute w-24 h-24 bg-white/25 rounded-full bottom-1/4 left-1/4 animate-bounce" style={{ animationDuration: '4s' }} />
        </div>

        <div className="relative flex flex-col items-center text-center max-w-sm w-full z-10 animate-fadeIn">
          {/* Main animated Wobbling Bubble character */}
          <div className="relative mb-6 transform hover:scale-105 transition-transform duration-300">
            <div className="w-24 h-24 bg-gradient-to-tr from-sky-400 to-emerald-300 rounded-full flex items-center justify-center border-4 border-white shadow-2xl relative animate-float">
              {/* Character inside loading bubble */}
              <span className="text-5xl select-none">{selectedSkin?.emoji || '🫧'}</span>
            </div>
          </div>

          <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight leading-none mb-1 drop-shadow-md">
            Bouncy Bubble
          </h2>
          <p className="text-sky-100 font-extrabold text-[10px] uppercase tracking-widest mb-8 drop-shadow-sm">
            Sunny Jumper Edition
          </p>

          <div className="w-full bg-sky-900/40 backdrop-blur-md rounded-3xl p-5 border border-white/20 shadow-2xl flex flex-col gap-3">
            <div className="flex justify-between items-center text-xs font-black text-sky-50">
              <span className="truncate max-w-[210px]">{loadingText}</span>
              <span className="font-mono text-emerald-300">{loadingProgress}%</span>
            </div>

            {/* Neon glowing progress bar track */}
            <div className="w-full h-4 bg-sky-950/60 rounded-full overflow-hidden p-1 border border-sky-850/30">
              <div 
                className="h-full bg-gradient-to-r from-emerald-400 via-teal-300 to-green-400 rounded-full transition-all duration-75 relative"
                style={{ width: `${loadingProgress}%` }}
              >
                {/* Shiny highlight reflection */}
                <div className="absolute inset-0 bg-white/30 h-1/2 rounded-full" />
              </div>
            </div>
          </div>

          <p className="text-[10px] text-sky-100/70 font-semibold mt-12 flex items-center gap-1.5 justify-center leading-none">
            🔋 Optimizing touch steering &bull; Mobile Ready
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full bg-[#E0F2FE] text-slate-700 font-sans flex flex-col items-center relative select-none ${currentScreen === 'playing' ? 'fixed inset-0 h-[100dvh] overflow-hidden touch-none p-0' : 'min-h-[100dvh] overflow-x-hidden p-2 sm:p-4 md:p-6'}`}>
      
      {/* Decorative ambient background clouds matching Natural Tones styling */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-25 z-0">
        <div className="absolute top-12 left-12 w-64 h-16 bg-white rounded-full blur-2xl"></div>
        <div className="absolute top-44 right-20 w-80 h-24 bg-white rounded-full blur-3xl"></div>
        <div className="absolute bottom-32 left-1/3 w-96 h-32 bg-white rounded-full blur-2xl"></div>
      </div>

      {/* STICKY ACCESSIBLE TOP BAR */}
      {currentScreen !== 'playing' && (
        <header className="relative z-20 w-full max-w-4xl flex justify-between items-center bg-white/75 backdrop-blur-md rounded-2xl px-5 py-3.5 shadow-md border-b-4 border-amber-100">
          <div 
            onClick={quitToMenu}
            className="flex items-center gap-2 cursor-pointer group"
          >
            <div className="w-10 h-10 bg-orange-400 rounded-xl flex items-center justify-center border-b-2 border-orange-600 font-black text-white text-lg group-hover:scale-105 transition-transform">
              🟠
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-800 tracking-tight leading-none">Bouncy Bubble</h1>
              <span className="text-[10px] font-bold text-sky-500 uppercase tracking-widest mt-1 block">Cartoon Platformer</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* User Profile Button */}
            <button
              onClick={() => setIsProfileOpen(true)}
              className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 rounded-full pl-1.5 pr-2.5 py-1 border border-slate-200 shadow-sm transition active:translate-y-[1px] cursor-pointer"
              title="Configure Player Profile"
            >
              {userAvatarId === 'custom' && userCustomAvatar ? (
                <img
                  src={userCustomAvatar}
                  alt={userName}
                  className="w-6.5 h-6.5 rounded-full object-cover border border-white shrink-0"
                />
              ) : (
                <div
                  className={`w-6.5 h-6.5 rounded-full flex items-center justify-center text-xs bg-gradient-to-r shrink-0 text-white font-bold leading-none select-none ${
                    PRESET_AVATARS.find(av => av.id === userAvatarId)?.bg || 'from-indigo-500 to-purple-600'
                  }`}
                >
                  {PRESET_AVATARS.find(av => av.id === userAvatarId)?.emoji || '🧑‍🚀'}
                </div>
              )}
              <span className="text-[11px] font-black text-slate-700 max-w-[65px] sm:max-w-[105px] truncate leading-none">
                {userName}
              </span>
            </button>

            {/* Main Global Stats indicators */}
            <div className="hidden sm:flex items-center gap-1.5 bg-slate-100/90 rounded-full px-3 py-1.5 border border-slate-200">
              <Trophy className="w-4 h-4 text-orange-500 fill-orange-200" />
              <span className="text-xs font-bold text-slate-600">Best:</span>
              <span className="text-sm font-black text-slate-800">{highScore}</span>
            </div>

            <div className="flex items-center gap-1.5 bg-amber-50 rounded-full px-3 py-1.5 border border-amber-200">
              <Coins className="w-4 h-4 text-amber-500 fill-amber-200" />
              <span className="text-sm font-black text-amber-700">{totalCoins}</span>
            </div>

            <button
              onClick={toggleMute}
              className="w-9 h-9 bg-white hover:bg-slate-100 rounded-xl border-b-2 border-slate-300 flex items-center justify-center text-slate-600 shadow-sm transition-all active:translate-y-[1px]"
              title={muted ? "Unmute sound" : "Mute sound"}
            >
              {muted ? <VolumeX className="w-5 h-5 text-rose-500" /> : <Volume2 className="w-5 h-5 text-emerald-500" />}
            </button>
          </div>
        </header>
      )}

      {/* CORE DISPLAY WINDOW VIEW SWITCHER */}
      <main className={`relative z-10 flex flex-col items-center justify-center w-full ${currentScreen === 'playing' ? 'h-full w-full max-w-none my-0 p-0 flex-1' : 'my-4 flex-1 max-w-5xl'}`}>

        {/* SCREEN 1: MAIN MENU SPLASH PAGE */}
        {currentScreen === 'menu' && (
          <div className="flex flex-col items-center text-center max-w-lg w-full bg-white/95 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border-4 border-amber-200 mx-auto animate-fadeIn">
            {/* Visual bouncy mascot circle */}
            <div className="relative mb-6 animate-float">
              <div 
                className="w-24 h-24 rounded-full flex items-center justify-center text-5xl font-bold text-white border-4 relative"
                style={{
                  backgroundColor: selectedSkin.color,
                  borderColor: selectedSkin.borderColor,
                  boxShadow: '0 8px 16px rgba(0,0,0,0.1)'
                }}
              >
                {/* Character face details */}
                <span className="text-4xl">{selectedSkin.emoji}</span>
              </div>
              <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-white rounded-full p-1.5 shadow-md border-2 border-white">
                <Sparkles className="w-4 h-4 fill-emerald-300" />
              </div>
            </div>

            <h2 className="text-4xl md:text-5xl font-black text-slate-800 tracking-tight leading-tight mb-2">
              Bouncy Bubble!
            </h2>
            <p className="text-slate-500 font-medium text-sm md:text-base mb-6 max-w-sm px-2">
              Help your cute bouncy friend climb sunny floating cliffs, dodge naughty slimes, and collect shiny sky coins!
            </p>

            {/* QUICK PLAYER PROFILE SECTOR */}
            <div className="w-full bg-slate-50/85 border border-slate-200/60 rounded-2xl px-4 py-3 mb-6 flex items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                {userAvatarId === 'custom' && userCustomAvatar ? (
                  <img
                    src={userCustomAvatar}
                    alt={userName}
                    className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
                  />
                ) : (
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-2xl bg-gradient-to-r shrink-0 shadow-sm ${
                      PRESET_AVATARS.find(av => av.id === userAvatarId)?.bg || 'from-indigo-500 to-purple-600'
                    }`}
                  >
                    {PRESET_AVATARS.find(av => av.id === userAvatarId)?.emoji || '🧑‍🚀'}
                  </div>
                )}
                <div className="text-left">
                  <span className="text-[10px] font-black text-sky-500 uppercase tracking-widest block leading-none mb-0.5">Player Profile</span>
                  <span className="text-sm font-black text-slate-800 block max-w-[155px] truncate leading-tight">{userName}</span>
                </div>
              </div>
              
              <button
                onClick={() => setIsProfileOpen(true)}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl font-bold text-xs select-none shadow-sm transition active:translate-y-[1px] cursor-pointer"
              >
                ✏️ Edit Profile
              </button>
            </div>

            {/* UPGRADE SHACK / SHOP SHORTCUT */}
            <div className="w-full bg-orange-50/70 border border-orange-100 rounded-2xl p-4 mb-6 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-orange-700 uppercase tracking-widest">Pre-Jump Gear Buffs</span>
                <span className="text-[10px] text-slate-400 font-bold">Use coins before starting</span>
              </div>
              
              <div className="grid grid-cols-2 gap-3.5">
                {/* Shield purchase */}
                <button
                  onClick={buyShieldPowerup}
                  disabled={hasShieldUpgrade || totalCoins < 15}
                  className={`p-2.5 rounded-xl border flex flex-col items-center text-center justify-center transition-all ${
                    hasShieldUpgrade
                      ? 'bg-blue-500 text-white border-blue-600 shadow-inner'
                      : totalCoins >= 15
                      ? 'bg-white hover:bg-blue-50/50 border-blue-200 hover:border-blue-300 cursor-pointer'
                      : 'bg-slate-100 border-slate-200 opacity-60 cursor-default'
                  }`}
                >
                  <Shield className="w-5 h-5 mb-1 shrink-0" />
                  <span className="text-xs font-black leading-none">{hasShieldUpgrade ? 'Active Shield' : 'Get Shield'}</span>
                  {!hasShieldUpgrade && <span className="text-[10px] font-bold mt-1 text-slate-500">15 Coins</span>}
                </button>

                {/* score multiplier */}
                <button
                  onClick={buyMultiplierPowerup}
                  disabled={scoreMultiplier > 1 || totalCoins < 25}
                  className={`p-2.5 rounded-xl border flex flex-col items-center text-center justify-center transition-all ${
                    scoreMultiplier > 1
                      ? 'bg-amber-500 text-slate-900 border-amber-600 shadow-inner'
                      : totalCoins >= 25
                      ? 'bg-white hover:bg-amber-50/50 border-amber-200 hover:border-amber-300 cursor-pointer'
                      : 'bg-slate-100 border-slate-200 opacity-60 cursor-default'
                  }`}
                >
                  <Flame className="w-5 h-5 mb-1 shrink-0" />
                  <span className="text-xs font-black leading-none">{scoreMultiplier > 1 ? 'Double Score' : 'Double Score'}</span>
                  {scoreMultiplier === 1 && <span className="text-[10px] font-bold mt-1 text-slate-500">25 Coins</span>}
                </button>
              </div>
            </div>

            {/* NAVIGATION BUTTONS */}
            <div className="flex flex-col gap-3.5 w-full">
              <button
                onClick={() => {
                  startLevel(0); // Launch Level 1 instantly
                }}
                className="w-full py-4 bg-emerald-400 text-white border-b-6 border-emerald-600 hover:bg-emerald-300 active:border-b-0 rounded-2xl flex items-center justify-center gap-2.5 font-black text-xl shadow-lg hover:shadow-xl transition-all active:translate-y-1 touch-none"
              >
                <Play className="fill-white w-5 h-5" />
                Quick Bounce
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setCurrentScreen('level-select')}
                  className="py-3 bg-sky-400 text-white border-b-4 border-sky-600 hover:bg-sky-300 active:border-b-0 rounded-2xl font-black text-sm shadow transition-all active:translate-y-[2px]"
                >
                  🏕️ Select Level
                </button>

                <button
                  onClick={() => setCurrentScreen('shop')}
                  className="py-3 bg-amber-400 border-b-4 border-amber-600 hover:bg-amber-300 active:border-b-0 text-amber-950 rounded-2xl font-black text-sm shadow flex items-center justify-center gap-1.5 transition-all active:translate-y-[2px]"
                >
                  🎨 Hero Skins
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 2: ACTIVE GAMEPLAY CANVAS VIEW */}
        {currentScreen === 'playing' && (
          <div className="animate-fadeIn w-full h-full flex flex-col items-center">
            <GameCanvas
              currentLevel={activeLevel}
              selectedSkin={selectedSkin}
              selectedPet={selectedPet}
              isMuted={muted}
              onCoinsCollected={handleCoinsCollected}
              onScoreUpdate={handleScoreUpdate}
              onLevelComplete={handleLevelComplete}
              onGameOver={handleGameOver}
              isPlaying={true}
              hasShieldUpgrade={hasShieldUpgrade}
              scoreMultiplier={scoreMultiplier}
              onQuit={quitToMenu}
            />
          </div>
        )}

        {/* SCREEN 3: SKINS SHOPPING COMPONENT CONTAINER */}
        {currentScreen === 'shop' && (
          <SkinsShop
            skins={skins}
            pets={pets}
            totalCoins={totalCoins}
            selectedSkinId={selectedSkinId}
            selectedPetId={selectedPetId}
            onSelectSkin={handleSelectSkin}
            onBuySkin={handleBuySkin}
            onSelectPet={handleSelectPet}
            onBuyPet={handleBuyPet}
            onClose={quitToMenu}
          />
        )}

        {/* SCREEN 4: LEVEL SELECTION MODULE */}
        {currentScreen === 'level-select' && (
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-6 shadow-2xl border-4 border-amber-200 max-w-4xl w-full mx-auto animate-fadeIn overflow-y-auto max-h-[90vh]">
            <h2 className="text-3xl font-black text-slate-800 tracking-tight leading-none mb-1">
              🏕️ Map Wilderness
            </h2>
            <p className="text-sm text-slate-400 font-medium mb-6">Explore cozy locations and test your bouncing limits!</p>

            {/* CLASSIC MAIN JOURNEY */}
            <div className="mb-8">
              <h3 className="text-md font-black text-orange-500 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-orange-100 pb-1.5 select-none">
                🧗 Climbing Main Journey
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {baseLevels.filter(l => l.id <= 20).map((lvl) => {
                  const index = baseLevels.findIndex(b => b.id === lvl.id);
                  const isLocked = lvl.id > unlockedLevelId;
                  const isActive = activeLevelIdx === index;

                  return (
                    <div
                      key={lvl.id}
                      className={`p-5 rounded-2xl border-2 flex flex-col justify-between transition-all relative ${
                        isLocked
                          ? 'border-slate-100 bg-slate-50/70 opacity-60'
                          : isActive
                          ? 'border-emerald-400 bg-emerald-50/50 shadow-md ring-2 ring-emerald-100'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-[10px] font-bold text-sky-500 uppercase tracking-widest leading-none">
                            Level {lvl.id < 10 ? '0' : ''}{lvl.id}
                          </span>
                          {isLocked && (
                            <span className="bg-slate-200 text-slate-500 font-bold text-[10px] px-2 py-0.5 rounded-full uppercase">
                              Locked
                            </span>
                          )}
                        </div>

                        <h3 className="font-extrabold text-slate-800 text-md leading-tight mb-1">
                          {lvl.name}
                        </h3>
                        <p className="text-xs text-slate-450 leading-relaxed font-semibold">
                          {lvl.description}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-bold">
                          <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-md border border-blue-100">
                            🎯 Goal: {lvl.targetHeight}ft
                          </span>
                          {lvl.hasWind && (
                            <span className="bg-emerald-50 text-emerald-700 px-2 py-1 rounded-md border border-emerald-100">
                              💨 Lateral Winds
                            </span>
                          )}
                          {lvl.id >= 4 && (
                            <span className="bg-purple-50 text-purple-700 px-2 py-1 rounded-md border border-purple-100">
                              ☁️ Clouds
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-6">
                        {isLocked ? (
                          <button
                            disabled
                            className="w-full py-2 bg-slate-100 text-slate-400 cursor-not-allowed text-xs font-bold rounded-xl"
                          >
                            Complete previous level to unlock
                          </button>
                        ) : (
                          <button
                            onClick={() => startLevel(index)}
                            className={`w-full py-2.5 rounded-xl text-center text-xs font-black flex items-center justify-center gap-1 border-b-2 transition-all ${
                              isActive
                                ? 'bg-emerald-400 border-emerald-600 text-white hover:bg-emerald-300'
                                : 'bg-slate-800 border-slate-950 text-white hover:bg-slate-700'
                            }`}
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            {isActive ? 'Restart Level' : 'Adventure Here'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* MYTHICAL / SPECIAL CHALLENGES */}
            <div>
              <h3 className="text-md font-black text-purple-600 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-purple-100 pb-1.5 select-none">
                🛸 Legendary Special Stages (Always Open!)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {baseLevels.filter(l => l.id > 20).map((lvl) => {
                  const index = baseLevels.findIndex(b => b.id === lvl.id);
                  const isActive = activeLevelIdx === index;

                  return (
                    <div
                      key={lvl.id}
                      className={`p-5 rounded-2xl border-2 flex flex-col justify-between transition-all relative ${
                        isActive
                          ? 'border-purple-400 bg-purple-50/50 shadow-md ring-2 ring-purple-100'
                          : 'border-purple-200 bg-purple-50/20 hover:border-purple-300'
                      }`}
                    >
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-[10px] font-bold text-purple-500 uppercase tracking-widest leading-none">
                            Special 0{lvl.id - 20}
                          </span>
                          <span className="bg-green-100 text-green-700 font-bold text-[10px] px-2 py-0.5 rounded-full uppercase">
                            Open
                          </span>
                        </div>

                        <h3 className="font-extrabold text-slate-800 text-md leading-tight mb-1">
                          {lvl.name}
                        </h3>
                        <p className="text-xs text-slate-450 leading-relaxed font-semibold">
                          {lvl.description}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-bold">
                          <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-md border border-blue-100">
                            🎯 Goal: {lvl.targetHeight}ft
                          </span>
                          {lvl.isSnowBonus && (
                            <span className="bg-sky-50 text-sky-700 px-2 py-1 rounded-md border border-sky-100">
                              ❄️ Snowstorm Blizzard
                            </span>
                          )}
                          {lvl.isVolcanoBonus && (
                            <span className="bg-red-50 text-red-700 px-2 py-1 rounded-md border border-red-100 animate-pulse">
                              🌋 Erupting Lava
                            </span>
                          )}
                          {lvl.isHorseBonus && (
                            <span className="bg-amber-50 text-amber-700 px-2 py-1 rounded-md border border-amber-100">
                              🐎 Camel Rodeo
                            </span>
                          )}
                          {lvl.isPlaneBonus && (
                            <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded-md border border-indigo-100">
                              🛩️ Retro Fighter Jet
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-6">
                        <button
                          onClick={() => startLevel(index)}
                          className={`w-full py-2.5 rounded-xl text-center text-xs font-black flex items-center justify-center gap-1 border-b-2 transition-all ${
                            isActive
                              ? 'bg-purple-500 border-purple-700 text-white hover:bg-purple-400'
                              : 'bg-slate-800 border-slate-950 text-white hover:bg-slate-700'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          {isActive ? 'Restart Level' : 'Adventure Here'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
              <button
                onClick={quitToMenu}
                className="px-6 py-2 bg-slate-800 text-white font-black text-xs rounded-2xl hover:bg-slate-700 transition-colors shadow border-b-4 border-slate-900 active:translate-y-[2px]"
              >
                Return to Hub
              </button>
            </div>
          </div>
        )}

        {/* SCREEN 5: GAME OVER BOARD */}
        {currentScreen === 'game-over' && (
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border-4 border-amber-200 max-w-sm w-full mx-auto animate-bounceIn text-center select-none">
            <span className="text-4xl">😵 Oops!</span>
            <h2 className="text-3xl font-black text-slate-800 mt-3 leading-none truncate">
              Bounces Exhausted
            </h2>
            <p className="text-slate-400 text-xs font-medium mt-1 mb-6">
              You mistimed your step or touched a hazard. Play again to climb higher!
            </p>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 mb-6 flex flex-col gap-2">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-slate-400 text-left">Your Ascent Score</span>
                <span className="text-slate-800 font-extrabold text-right">{activeScore} pts</span>
              </div>
              <div className="flex justify-between items-center text-xs font-bold border-t border-slate-100 pt-2 correlation">
                <span className="text-slate-400 text-left">Personal Best</span>
                <span className="text-orange-600 font-extrabold text-right">{highScore} pts</span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => startLevel(activeLevelIdx)}
                className="py-3 bg-emerald-400 text-white border-b-4 border-emerald-600 hover:bg-emerald-300 active:border-b-0 rounded-2xl font-black text-sm shadow flex items-center justify-center gap-1.5 transition-all active:translate-y-[2px]"
              >
                <RotateCcw className="w-4 h-4" /> Try Again
              </button>

              <button
                onClick={quitToMenu}
                className="py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold text-xs flex items-center justify-center gap-1 transition-all"
              >
                <Home className="w-3.5 h-3.5" /> Return to Menu Hub
              </button>
            </div>
          </div>
        )}

        {/* SCREEN 6: LEVEL COMPLETE SCREEN */}
        {currentScreen === 'level-complete' && (() => {
          const nextLevel = baseLevels[activeLevelIdx + 1];
          return (
            <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border-4 border-amber-200 max-w-sm w-full mx-auto text-center select-none animate-bounceIn">
              <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center text-3xl mx-auto border-4 border-amber-400 animate-bounce">
                🏆
              </div>

              <h2 className="text-3xl font-black text-slate-800 mt-4 leading-none">
                Level Finished!
              </h2>
              <p className="text-emerald-500 text-xs font-black uppercase tracking-widest mt-1 mb-3">
                Summit Conquered!
              </p>

              {/* Special Reward Card for UFO unlock */}
              {activeLevel.isVolcanoBonus && (
                <div className="mb-4 p-3.5 bg-purple-50 border-2 border-purple-300 rounded-2xl flex items-center gap-3.5 animate-bounceIn shadow-md">
                  <span className="text-4xl">🛸</span>
                  <div className="text-left">
                    <span className="text-[10px] font-black text-purple-600 block uppercase tracking-wider">CHALLENGE CLEARED!</span>
                    <span className="text-xs font-black text-slate-800 block">Cyber Alien UFO Skin Unlocked!</span>
                    <p className="text-[9px] text-slate-500 font-bold leading-tight mt-0.5">Equip it inside your Custom Hero Skins panel!</p>
                  </div>
                </div>
              )}

              {/* Elegant, high-impact "FREE PALESTINE" Banner */}
              <div className="my-4 p-3.5 bg-gradient-to-r from-red-600 via-stone-900 to-emerald-600 rounded-2xl border-2 border-slate-900 shadow-lg relative overflow-hidden animate-pulse">
                <div className="relative flex flex-col items-center justify-center gap-1">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl animate-bounce">🇵🇸</span>
                    <span className="text-xl font-black text-white tracking-widest drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                      FREE PALESTINE
                    </span>
                    <span className="text-2xl animate-bounce">🇵🇸</span>
                  </div>
                  <span className="text-[10px] font-black text-emerald-300 tracking-wider uppercase drop-shadow">
                    Peace &amp; Justice for all
                  </span>
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 mb-5 flex flex-col gap-2.5 text-xs font-bold text-left">
                <div className="flex justify-between">
                  <span className="text-slate-400">Location Completed</span>
                  <span className="text-slate-700 font-extrabold">{activeLevel.name}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 text-emerald-650">
                  <span>Coins Collected in Run</span>
                  <span className="font-extrabold text-amber-650">🪙 +{stageCoinsCollected} Coins</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2">
                  <span className="text-slate-400">Score Earned</span>
                  <span className="text-slate-700 font-extrabold">{activeScore} pts</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 text-emerald-600">
                  <span>Level Completion Bonus</span>
                  <span className="font-extrabold">+25 Coins</span>
                </div>
              </div>

              {/* Dynamic NEXT LEVEL description / goal summary */}
              {nextLevel ? (
                <div className="bg-sky-50/70 border border-sky-100 rounded-2xl p-4 mb-6 text-left">
                  <span className="text-[10px] font-bold text-sky-500 uppercase tracking-widest block mb-1">
                    Next Frontier: Stage 0{nextLevel.id}
                  </span>
                  <h4 className="text-md font-black text-slate-800 leading-tight mb-1">
                    {nextLevel.name}
                  </h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed font-semibold animate-pulse">
                    {nextLevel.description}
                  </p>
                  <div className="mt-2 text-[10px] bg-white border border-sky-200 text-sky-700 rounded-lg px-2 py-1 inline-block font-extrabold">
                    🎯 Climbing Peak: {nextLevel.targetHeight}ft
                  </div>
                </div>
              ) : (
                <div className="bg-purple-50 border border-purple-100 rounded-2xl p-4 mb-6 text-center animate-pulse">
                  <span className="text-lg">👑🌟⭐</span>
                  <h4 className="text-sm font-black text-purple-950 mt-1">Universal Grand Master!</h4>
                  <p className="text-[11px] text-purple-600 font-semibold mt-0.5">
                    You have conquered all 9 treacherous peaks with high-flying mastery!
                  </p>
                </div>
              )}

              {/* Claim bonus coins in local state and proceed to next level */}
              <button
                onClick={() => {
                  setTotalCoins(prev => prev + 25);
                  playLevelUpSound();

                  if (nextLevel) {
                    startLevel(activeLevelIdx + 1);
                  } else {
                    quitToMenu();
                  }
                }}
                className="w-full py-3.5 bg-amber-400 text-amber-950 border-b-4 border-amber-600 hover:bg-amber-300 active:border-b-0 rounded-2xl font-black text-sm shadow flex items-center justify-center gap-1.5 transition-all active:translate-y-[2px]"
              >
                {nextLevel ? (
                  <>
                    <span>Go to Stage 0{nextLevel.id}</span>
                    <ArrowRight className="w-4 h-4 shrink-0 animate-bounce" />
                  </>
                ) : (
                  "Return to Hub Victors"
                )}
              </button>
            </div>
          );
        })()}

        {/* SCREEN 7: INSTRUCTIONS HANDBOOK */}
        {currentScreen === 'instructions' && (
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-6 shadow-2xl border-4 border-amber-200 max-w-xl w-full mx-auto animate-fadeIn select-none text-left">
            <h2 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-2 mb-2">
              📖 Jumper Handbook
            </h2>
            <p className="text-sm text-slate-400 font-medium mb-6">Learn characters, tricks, platform elements and hazards.</p>

            <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
              
              {/* Keyboard vs Touch Section */}
              <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl">
                <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  🕹️ Controls (Keyboard & Touch)
                </h3>
                <ul className="text-xs text-slate-500 font-semibold space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li><strong>A / D</strong> or <strong>Left / Right Arrows</strong>: Move Bubbly left or right.</li>
                  <li><strong>Space</strong> or <strong>Up Arrow</strong>: Double-Jump and bounce manually off platform baselines!</li>
                  <li><strong>Screen Wrapper Wrap-Around</strong>: Stepping out of the left canvas boundary warps you instantly to the right side, and vice-versa! Utilize this helper to escape narrow dead ends.</li>
                  <li><strong>Touch / Click Zones</strong>: Play directly inside the mobile screen using matching physical buttons rendered in the margins.</li>
                </ul>
              </div>

              {/* Platforms Section */}
              <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl">
                <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  ☁️ Platform Elements
                </h3>
                <div className="grid grid-cols-2 gap-3 text-xs text-slate-500">
                  <div className="flex gap-1.5 items-start">
                    <span className="text-emerald-500">🟩</span>
                    <span className="font-semibold"><strong>Grass normal</strong>: Safe solid landing ground.</span>
                  </div>
                  <div className="flex gap-1.5 items-start">
                    <span className="text-orange-400">🟧</span>
                    <span className="font-semibold"><strong>Moving logs</strong>: Slides back and forth smoothly.</span>
                  </div>
                  <div className="flex gap-1.5 items-start">
                    <span className="text-yellow-500">🟥</span>
                    <span className="font-semibold"><strong>Spring coils</strong>: Launches you to ultra-high speeds!</span>
                  </div>
                  <div className="flex gap-1.5 items-start">
                    <span className="text-slate-300">☁️</span>
                    <span className="font-semibold"><strong>Cloud steps</strong>: Disintegrates quickly after a single bounce!</span>
                  </div>
                </div>
              </div>

              {/* Battle / Score details */}
              <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl">
                <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  👾 Enemy Defeat (Mario Stomp!)
                </h3>
                <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                  Dodge the dangerous spiky blocks and slimy pink monsters! If you touch them sideways, you will lose a shield booster or fail. However, <strong>landing directly on top</strong> of a pink patrolling monster from above will STOMP them out of orbit, rewarding you with huge point bonuses!
                </p>
              </div>

            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={quitToMenu}
                className="px-6 py-2.5 bg-slate-800 text-white font-black text-sm rounded-2xl hover:bg-slate-700 transition shadow border-b-4 border-slate-900 active:translate-y-[2px]"
              >
                Return to Hub
              </button>
            </div>
          </div>
        )}

      </main>

      {/* FOOTER KEYBOARD INSTRUCTIONS & HIGHLIGHTS */}
      {currentScreen !== 'playing' && (
        <footer className="relative z-10 p-4 flex flex-col items-center gap-1">
          <span className="text-[10px] text-slate-400/80 font-bold tracking-tight">
            Designed with Natural Tones &bull; Native Audio Synthesizer Enabled
          </span>
        </footer>
      )}

      {/* USER PROFILE CUSTOMIZATION MODAL PORTAL */}
      <AnimatePresence>
        {isProfileOpen && (
          <UserProfileModal
            onClose={() => setIsProfileOpen(false)}
            onUpdate={handleProfileUpdate}
            currentName={userName}
            currentAvatarId={userAvatarId}
            currentCustomAvatar={userCustomAvatar}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
