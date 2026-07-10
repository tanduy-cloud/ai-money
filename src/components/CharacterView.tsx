import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CharacterStateManager, CharacterState } from '../core/CharacterStateManager';

interface CharacterViewProps {
  imageSrc: string;
  isLandscape?: boolean;
}

export const CharacterView: React.FC<CharacterViewProps> = ({ imageSrc, isLandscape }) => {
  const [state, setState] = useState<CharacterState>('welcome');

  useEffect(() => {
    const manager = CharacterStateManager.getInstance();
    setState(manager.getState());
    const unsubscribe = manager.subscribe((newState) => {
      setState(newState);
    });
    return unsubscribe;
  }, []);

  // Define animations based on state
  const getBaseAnimation = () => {
    switch (state) {
      case 'idle':
        return {
          scale: [1, 1.015, 1],
          y: [0, -3, 0],
          rotate: [0, 0.5, 0],
          transition: { duration: 6, repeat: Infinity, ease: 'easeInOut' }
        };
      case 'thinking':
        return {
          scale: [1.02, 1.04, 1.02],
          y: [-2, -6, -2],
          rotate: [-1, 1, -1],
          transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' }
        };
      case 'speaking':
        return {
          scale: [1.01, 1.03, 1.01],
          y: [0, -4, 0],
          rotate: [0.5, 1.5, 0.5],
          transition: { duration: 3, repeat: Infinity, ease: 'easeInOut' }
        };
      case 'happy':
        return {
          scale: [1.03, 1.06, 1.03],
          y: [-5, -10, -5],
          rotate: [-2, 2, -2],
          transition: { duration: 2, repeat: Infinity, ease: 'easeInOut' }
        };
      case 'celebrate':
        return {
          scale: [1.05, 1.1, 1.05],
          y: [-10, -20, -10],
          rotate: [-3, 3, -3],
          transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
        };
      case 'warning':
        return {
          scale: [0.98, 1, 0.98],
          y: [2, 0, 2],
          rotate: [-1, -2, -1],
          transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' }
        };
      case 'welcome':
        return {
          scale: [1.05, 1],
          y: [-5, 0],
          opacity: [0.8, 1],
          transition: { duration: 2, ease: 'easeOut' }
        };
      default:
        return {
          scale: 1,
          y: 0,
          rotate: 0,
          transition: { duration: 1 }
        };
    }
  };

  const getBlurAnimation = () => {
    const base = getBaseAnimation();
    return {
      ...base,
      scale: Array.isArray(base.scale) ? base.scale.map(s => s * 1.02) : base.scale, // Slightly larger for blur
    };
  };

  const anim = getBaseAnimation();
  const blurAnim = getBlurAnimation();

  // Floating effects based on state
  const renderEffects = () => {
    if (state === 'thinking') {
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-indigo-500/10 pointer-events-none transition-opacity duration-500"
        />
      );
    }
    if (state === 'warning') {
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-rose-500/10 pointer-events-none transition-opacity duration-500"
        />
      );
    }
    if (state === 'happy' || state === 'celebrate') {
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-amber-400/10 pointer-events-none transition-opacity duration-500"
        />
      );
    }
    return null;
  };

  const maskImage = isLandscape 
    ? 'radial-gradient(ellipse at 50% 40%, black 30%, rgba(0,0,0,0.7) 50%, transparent 80%)'
    : 'radial-gradient(circle at 50% 30%, black 30%, rgba(0,0,0,0.85) 50%, transparent 100%)';

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
      
      <AnimatePresence>
        <motion.div
          key={imageSrc}
          initial={{ opacity: 0, filter: 'blur(10px)' }}
          animate={{ opacity: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, filter: 'blur(10px)' }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
          className="absolute inset-0 z-0"
        >
          {/* Layer 1: Background Blur Atmosphere */}
          <motion.img
            src={imageSrc}
            alt="Nami Background Blur"
            animate={blurAnim}
            className={`w-full h-full object-cover object-top opacity-50 blur-[15px]`}
          />
          {/* Layer 2: Sharp Nami Character */}
          <motion.img
            src={imageSrc}
            alt="Nami Character"
            animate={anim}
            style={{
              WebkitMaskImage: maskImage,
              maskImage: maskImage,
              height: '100%',
              width: '100%',
              maxWidth: '100%',
              top: 0,
            }}
            className="absolute inset-0 w-full h-full object-cover object-top origin-bottom filter saturate-[1.1] brightness-[1.1]"
          />
        </motion.div>
      </AnimatePresence>

      {/* Effects Layer */}
      <AnimatePresence>
        {renderEffects()}
      </AnimatePresence>

      {/* Particle Effects (Stars for happy/celebrate, confetti for celebrate) */}
      <AnimatePresence>
        {(state === 'happy' || state === 'celebrate') && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: 50 }}
            animate={{ opacity: [0, 1, 0], scale: [0.5, 1.2, 0.5], y: -50 }}
            transition={{ duration: 2, repeat: Infinity }}
            className={`absolute pointer-events-none text-2xl z-20 ${isLandscape ? 'left-[50%] top-[40%]' : 'left-[50%] top-[30%]'}`}
            style={{ transform: 'translate(-50%, -50%)' }}
          >
            ✨
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
