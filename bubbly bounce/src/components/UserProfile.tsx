import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, Upload, Trash2, Check, X, Dice5, AlertCircle, Sparkles } from 'lucide-react';

interface UserProfileProps {
  onClose: () => void;
  onUpdate: (name: string, avatarId: string, customAvatarUrl: string | null) => void;
  currentName: string;
  currentAvatarId: string;
  currentCustomAvatar: string | null;
}

export const PRESET_AVATARS = [
  { id: 'astronaut', emoji: '🧑‍🚀', label: 'Cosmic Cadet', bg: 'from-indigo-500 to-purple-600' },
  { id: 'fox', emoji: '🦊', label: 'Red Fox', bg: 'from-orange-400 to-amber-600' },
  { id: 'bunny', emoji: '🐰', label: 'Bubble Bunny', bg: 'from-pink-400 to-rose-500' },
  { id: 'frog', emoji: '🐸', label: 'Ribbit Jumper', bg: 'from-emerald-400 to-teal-600' },
  { id: 'unicorn', emoji: '🦄', label: 'Magic Pony', bg: 'from-purple-400 to-fuchsia-500' },
  { id: 'alien', emoji: '👾', label: 'Alien Bob', bg: 'from-violet-500 to-indigo-700' },
  { id: 'panda', emoji: '🐼', label: 'Bamboo Climber', bg: 'from-emerald-500 to-green-700' },
  { id: 'chick', emoji: '🐥', label: 'Golden Chick', bg: 'from-amber-300 to-yellow-500' },
];

const RANDOM_FIRST_NAMES = [
  'Super', 'Mega', 'Hyper', 'Bouncy', 'Leaping', 'Dashing', 'Cosmic', 'Golden',
  'Slimey', 'Royal', 'Swift', 'Cloud', 'Wild', 'Neon', 'Turbo', 'Shadow'
];

const RANDOM_LAST_NAMES = [
  'Jumper', 'Climber', 'Bob', 'Hopper', 'Cadet', 'Champion', 'Sparks', 'Panda',
  'Kitten', 'Stomper', 'Hero', 'Rover', 'Ranger', 'Captain', 'Maverick', 'Glider'
];

export const UserProfileModal: React.FC<UserProfileProps> = ({
  onClose,
  onUpdate,
  currentName,
  currentAvatarId,
  currentCustomAvatar,
}) => {
  const [name, setName] = useState(currentName);
  const [selectedAvatarId, setSelectedAvatarId] = useState(currentAvatarId);
  const [customAvatar, setCustomAvatar] = useState<string | null>(currentCustomAvatar);
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generate a funny randomized hero title
  const generateRandomName = () => {
    const first = RANDOM_FIRST_NAMES[Math.floor(Math.random() * RANDOM_FIRST_NAMES.length)];
    const last = RANDOM_LAST_NAMES[Math.floor(Math.random() * RANDOM_LAST_NAMES.length)];
    setName(`${first} ${last}`);
    setErrorMsg(null);
  };

  // Process selected image file
  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Holy guacamole! Please select a valid image file. 🖼️');
      return;
    }

    // Limit to 180kb to avoid blowing localStorage boundaries
    if (file.size > 180 * 1024) {
      setErrorMsg('Oops! Image is too large (max 180KB). Try a smaller avatar or crop it first! 📐');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) {
        setCustomAvatar(result);
        setSelectedAvatarId('custom');
        setErrorMsg(null);
      }
    };
    reader.onerror = () => {
      setErrorMsg('Failed to process image file. Try again!');
    };
    reader.readAsDataURL(file);
  };

  // Drag-and-drop mechanics
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const parseFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleRemoveCustomAvatar = () => {
    setCustomAvatar(null);
    if (selectedAvatarId === 'custom') {
      setSelectedAvatarId(PRESET_AVATARS[0].id);
    }
  };

  const handleSave = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg('Every climber needs an epic nickname! Name cannot be empty.');
      return;
    }
    if (trimmedName.length > 25) {
      setErrorMsg('Nickname is too long (maximum 25 characters).');
      return;
    }

    onUpdate(trimmedName, selectedAvatarId, customAvatar);
    onClose();
  };

  // Find visual background color/emoji for presets to use in visual preview
  const activePreset = PRESET_AVATARS.find(av => av.id === selectedAvatarId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal Card wrapper */}
      <motion.div
        initial={{ scale: 0.9, y: 15, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.9, y: 15, opacity: 0 }}
        className="relative bg-white rounded-3xl p-6 shadow-2xl border-4 border-amber-200 max-w-md w-full z-10 select-none max-h-[92vh] overflow-y-auto flex flex-col gap-5"
      >
        <div className="flex justify-between items-start">
          <div className="flex gap-2.5 items-center">
            <span className="text-2xl">⚡</span>
            <div>
              <h3 className="font-extrabold text-2xl text-slate-800 tracking-tight leading-none">
                Climber Profile
              </h3>
              <p className="text-xs text-slate-400 font-bold mt-1.5 uppercase tracking-wide">
                Customise Challenger Attributes
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Visual Badge Preview */}
        <div className="flex bg-slate-50 rounded-2xl p-4 border border-slate-150 justify-center items-center gap-4">
          <div className="relative">
            {selectedAvatarId === 'custom' && customAvatar ? (
              <img
                src={customAvatar}
                alt="Custom Avatar"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border-4 border-white shadow-md"
              />
            ) : (
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl border-4 border-white shadow-md bg-gradient-to-r ${
                  activePreset ? activePreset.bg : 'from-orange-400 to-amber-600'
                }`}
              >
                {activePreset ? activePreset.emoji : '🧑‍🚀'}
              </div>
            )}
            <div className="absolute -bottom-1 -right-1 bg-amber-400 text-white rounded-full p-1 border-2 border-white shadow-sm">
              <Camera className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-bold text-sky-500 uppercase tracking-widest block leading-none mb-1">
              Active Challenger
            </span>
            <h4 className="font-black text-slate-800 text-lg leading-tight truncate">
              {name.trim() || 'Bouncy Cadet'}
            </h4>
            <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase px-2 py-0.5 rounded-md border border-emerald-100 mt-1">
              <Sparkles className="w-2.5 h-2.5 fill-emerald-300" />
              Ready to Leap
            </span>
          </div>
        </div>

        {/* Form elements */}
        <div className="space-y-4">
          {/* Nickname Inputs */}
          <div>
            <label className="text-xs font-black text-slate-600 uppercase tracking-widest block mb-1.5">
              Challenger Name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Name your hero..."
                value={name}
                maxLength={25}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrorMsg(null);
                }}
                className="flex-1 bg-slate-50/50 hover:bg-slate-50 border-2 border-slate-200 focus:border-orange-400 rounded-xl px-3.5 py-2.5 text-sm font-bold text-slate-800 leading-none outline-none transition"
              />
              <button
                type="button"
                onClick={generateRandomName}
                className="px-3 bg-amber-100 hover:bg-amber-200 text-amber-800 border-b-4 border-amber-300 active:border-b-0 hover:border-amber-400 rounded-xl font-bold text-xs flex items-center justify-center gap-1 transition-all active:translate-y-[2px]"
                title="Roll random funny nickname!"
              >
                <Dice5 className="w-4 h-4 animate-spin-slow text-amber-700" />
                <span>Reroll</span>
              </button>
            </div>
          </div>

          {/* Preset Avatar Picker */}
          <div>
            <label className="text-xs font-black text-slate-600 uppercase tracking-widest block mb-2">
              Select Character Avatar
            </label>
            <div className="grid grid-cols-4 gap-2.5">
              {PRESET_AVATARS.map((preset) => {
                const isSelected = selectedAvatarId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setSelectedAvatarId(preset.id);
                      setErrorMsg(null);
                    }}
                    className={`h-11 rounded-xl flex items-center justify-center text-xl transition-all relative cursor-pointer border-2 bg-gradient-to-br ${preset.bg} ${
                      isSelected
                        ? 'border-slate-800 scale-105 shadow ring-4 ring-orange-200'
                        : 'border-transparent opacity-85 hover:opacity-100'
                    }`}
                    title={preset.label}
                  >
                    <span>{preset.emoji}</span>
                    {isSelected && (
                      <div className="absolute -top-1 -right-1 bg-slate-800 text-white rounded-full p-0.5 border border-white">
                        <Check className="w-2.5 h-2.5 text-emerald-400 stroke-[4px]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Drag & Drop Custom Upload Panel */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-black text-slate-600 uppercase tracking-widest block">
                Or Upload Custom Picture
              </label>
              {customAvatar && (
                <button
                  type="button"
                  onClick={handleRemoveCustomAvatar}
                  className="text-[10px] font-black text-rose-500 hover:text-rose-700 flex items-center gap-1 uppercase transition cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete Photo</span>
                </button>
              )}
            </div>

            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition text-center min-h-[95px] relative overflow-hidden ${
                selectedAvatarId === 'custom' && customAvatar
                  ? 'border-emerald-300 bg-emerald-50/20'
                  : dragActive
                  ? 'border-orange-400 bg-orange-50/40 scale-[1.01]'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100/70 hover:border-slate-300'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={parseFileSelect}
                className="hidden"
              />

              {customAvatar ? (
                <div className="flex flex-col items-center gap-1.5">
                  <div className="relative">
                    <img
                      src={customAvatar}
                      alt="Uploaded preview"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-full object-cover border-2 border-emerald-400 shadow-inner"
                    />
                    <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 border border-white shadow-inner">
                      <Check className="w-2.5 h-2.5 stroke-[4px]" />
                    </div>
                  </div>
                  <span className="text-[10px] text-emerald-600 font-extrabold uppercase">
                    Custom Photo Loaded!
                  </span>
                </div>
              ) : (
                <>
                  <Upload className={`w-5 h-5 mb-1.5 ${dragActive ? 'text-orange-500 animate-bounce' : 'text-slate-400'}`} />
                  <p className="text-[11px] font-bold text-slate-500 leading-snug">
                    Drag and drop image here or <span className="text-sky-500 text-[11px] underline">browse</span>
                  </p>
                  <span className="text-[9px] text-slate-400 font-medium mt-1">
                    JPEG/PNG size limit: 180KB max
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Error notification display */}
        <AnimatePresence>
          {errorMsg && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-rose-50 border border-rose-100 rounded-xl p-3 flex gap-2 items-start"
            >
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <p className="text-xs text-rose-700 font-bold leading-normal">
                {errorMsg}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer save/dismiss actions */}
        <div className="flex gap-3 justify-end border-t border-slate-100 pt-3.5 mt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-slate-500 hover:text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-100 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2.5 bg-emerald-400 hover:bg-emerald-300 text-white rounded-xl font-black text-xs border-b-4 border-emerald-600 active:border-b-0 hover:border-emerald-500 transition-all active:translate-y-[2px]"
          >
            Save Profile
          </button>
        </div>
      </motion.div>
    </div>
  );
};
