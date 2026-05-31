import React, { useState } from 'react';
import { Skin, Pet } from '../types';
import { Sparkles, Coins } from 'lucide-react';

interface SkinsShopProps {
  skins: Skin[];
  pets: Pet[];
  totalCoins: number;
  selectedSkinId: string;
  selectedPetId: string;
  onSelectSkin: (skinId: string) => void;
  onBuySkin: (skinId: string, cost: number) => void;
  onSelectPet: (petId: string) => void;
  onBuyPet: (petId: string, cost: number) => void;
  onClose: () => void;
}

export const SkinsShop: React.FC<SkinsShopProps> = ({
  skins,
  pets,
  totalCoins,
  selectedSkinId,
  selectedPetId,
  onSelectSkin,
  onBuySkin,
  onSelectPet,
  onBuyPet,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'skins' | 'pets'>('skins');

  return (
    <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-6 shadow-2xl border-4 border-amber-200 max-w-2xl w-full mx-auto animate-fadeIn select-none">
      {/* SHOP HEADER */}
      <div className="flex justify-between items-center mb-5 border-b-2 border-slate-100 pb-3">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            🏪 Customization Hub
          </h2>
          <p className="text-sm text-slate-500 font-medium">Equip your perfect style and active companions!</p>
        </div>

        <div className="bg-amber-100 px-4 py-2 rounded-2xl flex items-center gap-2 border-b-4 border-amber-300 shadow-sm shrink-0">
          <Coins className="text-amber-500 w-5 h-5 fill-amber-300" />
          <span className="text-xl font-black text-amber-700">{totalCoins}</span>
        </div>
      </div>

      {/* TABS SELECTOR */}
      <div className="flex gap-2 p-1 bg-slate-100 rounded-2xl mb-5">
        <button
          onClick={() => setActiveTab('skins')}
          className={`flex-1 py-3 text-sm font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 ${
            activeTab === 'skins'
              ? 'bg-amber-400 text-slate-900 shadow-md border-b-2 border-amber-500'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          🎨 Character Skins ({skins.length})
        </button>
        <button
          onClick={() => setActiveTab('pets')}
          className={`flex-1 py-3 text-sm font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 ${
            activeTab === 'pets'
              ? 'bg-amber-400 text-slate-900 shadow-md border-b-2 border-amber-500'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          🐾 Buddy Pets ({pets?.length || 0})
        </button>
      </div>

      {/* MAIN CONTAINER CONTENT */}
      {activeTab === 'skins' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-96 overflow-y-auto pr-2">
          {skins.map(skin => {
            const isSelected = skin.id === selectedSkinId;
            const canAfford = totalCoins >= skin.cost;

            return (
              <div
                key={skin.id}
                onClick={() => {
                  if (skin.unlocked) {
                    onSelectSkin(skin.id);
                  }
                }}
                className={`p-4 rounded-2xl border-2 flex flex-col justify-between transition-all duration-200 cursor-pointer text-left relative overflow-hidden ${
                  isSelected
                    ? 'border-orange-500 bg-orange-50/50 shadow-md ring-2 ring-orange-200'
                    : skin.unlocked
                    ? 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                    : 'border-slate-100 bg-slate-50/70 opacity-90'
                }`}
              >
                {isSelected && (
                  <div className="absolute top-2 right-2 bg-orange-500 text-white font-bold text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Adopted
                  </div>
                )}

                <div className="flex items-start gap-3">
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center font-bold text-3xl border-2 shadow-inner shrink-0 relative"
                    style={{
                      backgroundColor: skin.color,
                      borderColor: skin.borderColor
                    }}
                  >
                    {/* Eye decals inside preview */}
                    <div className="absolute top-4 left-3 w-3 h-3 bg-white rounded-full flex items-center justify-center">
                      <div className="w-1 h-1 bg-slate-900 rounded-full" />
                    </div>
                    <div className="absolute top-4 right-3 w-3 h-3 bg-white rounded-full flex items-center justify-center">
                      <div className="w-1 h-1 bg-slate-900 rounded-full" />
                    </div>
                    {/* Smile */}
                    <div className="absolute top-8 w-2 h-1 border-b-2 border-slate-900 rounded-full" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-extrabold text-slate-800 text-md truncate flex items-center gap-1.5">
                      {skin.name}
                    </h3>
                    <p className="text-[11px] text-emerald-600 font-bold mt-0.5 flex items-start gap-1 leading-tight">
                      <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
                      <span>{skin.bonus || 'No passive powerups'}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex gap-2 items-center">
                  {skin.unlocked ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectSkin(skin.id);
                      }}
                      className={`flex-1 py-1.5 rounded-xl text-center text-xs font-bold transition-all ${
                        isSelected
                          ? 'bg-orange-500 text-white cursor-default'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {isSelected ? 'Equipped' : 'Equip Skin'}
                    </button>
                  ) : skin.cost === 0 ? (
                    <div className="flex-1 py-1.5 px-2.5 rounded-xl bg-purple-50 text-purple-700 font-black text-[10px] text-center border border-purple-200 flex items-center justify-center gap-1 leading-tight select-none">
                      🛸 Beat Volcano Special Stage!
                    </div>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (canAfford) {
                          onBuySkin(skin.id, skin.cost);
                        }
                      }}
                      disabled={!canAfford}
                      className={`flex-1 py-1.5 px-3 rounded-xl text-center text-xs font-black flex items-center justify-center gap-1 border-b-2 transition-all ${
                        canAfford
                          ? 'bg-amber-400 border-amber-600 text-amber-950 hover:bg-amber-300 hover:translate-y-[1px]'
                          : 'bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      Unlock for {skin.cost}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* PETS SHOP PANEL */
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-96 overflow-y-auto pr-2">
          {pets.map(pet => {
            const isSelected = pet.id === selectedPetId;
            const canAfford = totalCoins >= pet.cost;

            return (
              <div
                key={pet.id}
                onClick={() => {
                  if (pet.unlocked) {
                    onSelectPet(pet.id);
                  }
                }}
                className={`p-4 rounded-2xl border-2 flex flex-col justify-between transition-all duration-200 cursor-pointer text-left relative overflow-hidden ${
                  isSelected
                    ? 'border-violet-500 bg-violet-50/50 shadow-md ring-2 ring-violet-200'
                    : pet.unlocked
                    ? 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                    : 'border-slate-100 bg-slate-50/70 opacity-90'
                }`}
              >
                {isSelected && (
                  <div className="absolute top-2 right-2 bg-violet-600 text-white font-bold text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Equipped
                  </div>
                )}

                <div className="flex items-start gap-4">
                  {/* Pet Illustration and Emoji Circle */}
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-4xl border-2 shadow-inner shrink-0 relative animate-bounce"
                    style={{
                      backgroundColor: pet.color,
                      borderColor: pet.borderColor,
                      animationDuration: '2.5s'
                    }}
                  >
                    <span>{pet.emoji}</span>
                    {/* Tiny hover effect base */}
                    <div className="absolute -bottom-1 w-8 h-1.5 bg-black/10 rounded-full blur-[1px]" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-extrabold text-slate-800 text-md truncate flex items-center gap-1">
                      {pet.name}
                    </h3>
                    <p className="text-[11px] text-violet-600 font-extrabold mt-0.5 flex items-start gap-1 leading-tight">
                      <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
                      <span>{pet.bonus}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex gap-2 items-center">
                  {pet.unlocked ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectPet(pet.id);
                      }}
                      className={`flex-1 py-1.5 rounded-xl text-center text-xs font-bold transition-all ${
                        isSelected
                          ? 'bg-violet-600 text-white cursor-default'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {isSelected ? 'With You!' : '召唤 Summon Buddy'}
                    </button>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (canAfford) {
                          onBuyPet(pet.id, pet.cost);
                        }
                      }}
                      disabled={!canAfford}
                      className={`flex-1 py-1.5 px-3 rounded-xl text-center text-xs font-black flex items-center justify-center gap-1 border-b-2 transition-all ${
                        canAfford
                          ? 'bg-violet-500 border-violet-700 text-white hover:bg-violet-400 hover:translate-y-[1px]'
                          : 'bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      Buy for {pet.cost} Coins
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FOOTER CONTROL */}
      <div className="mt-6 flex justify-end">
        <button
          onClick={onClose}
          className="px-6 py-2.5 bg-slate-800 text-white font-black text-sm rounded-2xl hover:bg-slate-700 transition-colors shadow-md border-b-4 border-slate-950 hover:translate-y-[1px]"
        >
          Return to Hub
        </button>
      </div>
    </div>
  );
};
