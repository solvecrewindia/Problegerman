import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const UNIT = { xs: 2.5, sm: 3.1, md: 6, lg: 8 };

const STATE_LABEL = {
  idle: 'Voice assistant is idle',
  listening: 'Voice assistant is listening',
  thinking: 'Voice assistant is thinking',
  speaking: 'Voice assistant is speaking',
};

const loop = (duration, delay = 0) => ({
  duration,
  delay,
  repeat: Infinity,
  ease: 'easeInOut',
});

function useSimulatedLevels(active, count, external) {
  const [levels, setLevels] = useState(() => Array(count).fill(0.2));

  useEffect(() => {
    if (!active) {
      setLevels(Array(count).fill(0.2));
      return undefined;
    }
    let amp = 0.5;
    const mid = (count - 1) / 2;
    const id = window.setInterval(() => {
      amp = Math.min(1, Math.max(0.15, amp + (Math.random() - 0.5) * 0.5));
      setLevels((prev) =>
        Array.from({ length: count }, (_, i) => {
          const env = 1 - (Math.abs(i - mid) / (mid + 1)) * 0.65;
          const loudness = external ?? amp;
          const target = Math.min(
            1,
            env * (0.2 + loudness * 0.8 * (0.5 + Math.random() * 0.5))
          );
          return (prev[i] ?? 0.2) * 0.35 + target * 0.65;
        })
      );
    }, 90);
    return () => window.clearInterval(id);
  }, [active, count, external]);

  return levels;
}

export function AIVoiceVisualizer({
  state = 'idle',
  size = 'md',
  level,
  bars = 9,
  label,
  className = '',
}) {
  const reduced = Boolean(useReducedMotion());
  const count = Math.max(5, Math.min(15, Math.round(bars)));
  const mid = (count - 1) / 2;
  const centre = Math.floor(mid);

  const u = UNIT[size] ?? UNIT.md;
  const gap = u * 2.2;
  const maxH = u * 10.5;
  const radius = u * 3.4;
  const dot = u * 0.95;
  const boxW = count * gap + u * 1.5;
  const boxH = maxH + u * 1.5;

  const levels = useSimulatedLevels(
    state === 'listening' && !reduced,
    count,
    level
  );

  const outerTarget = (i, env, angle) => {
    const x = (i - mid) * gap;
    switch (state) {
      case 'idle':
        return i === centre
          ? { width: u * 2.4, height: u * 2.4, x: 0, y: 0, opacity: 1 }
          : { width: u * 0.6, height: u * 0.6, x: 0, y: 0, opacity: 0 };
      case 'listening':
        return {
          width: u,
          height: Math.max(
            u,
            (reduced ? env * 0.5 : levels[i] ?? 0.2) * maxH
          ),
          x,
          y: 0,
          opacity: 1,
        };
      case 'thinking':
        return {
          width: dot,
          height: dot,
          x: Math.cos(angle) * radius,
          y: Math.sin(angle) * radius,
          opacity: 1,
        };
      case 'speaking':
        return {
          width: u,
          height: Math.max(
            u * 1.2,
            maxH * (0.35 + 0.65 * env) * (reduced ? 0.8 : 1)
          ),
          x,
          y: 0,
          opacity: 1,
        };
      default:
        return { width: u, height: u, x, y: 0, opacity: 1 };
    }
  };

  const innerTarget = (i) => {
    const rest = {
      scale: 1,
      scaleY: 1,
      opacity: 1,
      transition: { duration: 0.3 },
    };
    if (reduced) return rest;
    switch (state) {
      case 'idle':
        return i === centre
          ? {
              scale: [1, 1.25, 1],
              opacity: [1, 0.75, 1],
              scaleY: 1,
              transition: {
                scale: loop(3.2),
                opacity: loop(3.2),
                default: { duration: 0.3 },
              },
            }
          : rest;
      case 'thinking':
        return {
          scale: [1, 0.55, 1],
          opacity: [1, 0.4, 1],
          scaleY: 1,
          transition: {
            scale: loop(1.2, i * 0.12),
            opacity: loop(1.2, i * 0.12),
            default: { duration: 0.3 },
          },
        };
      case 'speaking':
        return {
          scaleY: [1, 0.4 + 0.08 * (i % 3), 1, 0.65, 1],
          scale: 1,
          opacity: 1,
          transition: {
            scaleY: loop(0.9 + (i % 4) * 0.13, i * 0.05),
            default: { duration: 0.3 },
          },
        };
      default:
        return rest;
    }
  };

  const outerTransition = reduced
    ? { duration: 0.2 }
    : {
        type: 'spring',
        stiffness: state === 'listening' ? 420 : 200,
        damping: state === 'listening' ? 15 : 24,
        mass: 0.6,
      };

  const thinking = state === 'thinking' && !reduced;

  return (
    <span
      role="img"
      aria-label={label ?? STATE_LABEL[state]}
      className={`ai-voice-visualizer ${className}`.trim()}
      style={{ width: boxW, height: boxH }}
    >
      <motion.span
        aria-hidden="true"
        initial={false}
        className="ai-voice-glow"
        style={{ width: boxH * 1.05, height: boxH * 1.05 }}
        animate={
          reduced
            ? { opacity: 0.3, scale: 1 }
            : state === 'idle'
              ? {
                  opacity: 0.2,
                  scale: [1, 1.25, 1],
                  transition: { scale: loop(3.2), default: { duration: 0.4 } },
                }
              : state === 'speaking'
                ? {
                    opacity: 0.45,
                    scale: [1, 1.15, 1],
                    transition: {
                      scale: loop(1.4),
                      default: { duration: 0.4 },
                    },
                  }
                : {
                    opacity: state === 'thinking' ? 0.35 : 0.45,
                    scale: 1,
                    transition: { duration: 0.4 },
                  }
        }
      />

      <motion.span
        aria-hidden="true"
        initial={false}
        className="ai-voice-orbit"
        animate={{ rotate: thinking ? 360 : 0 }}
        transition={
          thinking
            ? { duration: 2.6, repeat: Infinity, ease: 'linear' }
            : { duration: 0.5, ease: 'easeOut' }
        }
      >
        {Array.from({ length: count }, (_, i) => {
          const env = 1 - (Math.abs(i - mid) / (mid + 1)) * 0.65;
          const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
          return (
            <motion.span
              key={i}
              initial={false}
              animate={outerTarget(i, env, angle)}
              transition={outerTransition}
              className="ai-voice-bar-slot"
            >
              <motion.span
                initial={false}
                animate={innerTarget(i)}
                className="ai-voice-bar-pill"
              />
            </motion.span>
          );
        })}
      </motion.span>
    </span>
  );
}
