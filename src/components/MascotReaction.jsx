import React from 'react';
import bearSleep from '../Icons/bear-sleep.png';
import bearListen from '../Icons/bear-listen.png';
import bearSpeak from '../Icons/bear-speak.png';
import bearHappy from '../Icons/bear-happy.png';
import bearTry from '../Icons/bear-try.png';
import bearWave from '../Icons/brandambassador.png';

const MASCOT_MAP = {
  sleep: { src: bearSleep, alt: 'Bear mascot sleeping' },
  listen: { src: bearListen, alt: 'Bear mascot listening closely' },
  speak: { src: bearSpeak, alt: 'Bear mascot holding microphone' },
  happy: { src: bearHappy, alt: 'Bear mascot celebrating' },
  try: { src: bearTry, alt: 'Bear mascot thinking' },
  wave: { src: bearWave, alt: 'Bear mascot waving' },
};

export default function MascotReaction({ mood = 'sleep' }) {
  const active = MASCOT_MAP[mood] || MASCOT_MAP.sleep;

  return (
    <div className="mascot-stage" aria-hidden="true">
      <img
        key={mood}
        src={active.src}
        alt={active.alt}
        className={`mascot-stage-img is-${mood}`}
      />
    </div>
  );
}
