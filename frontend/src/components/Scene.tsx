import { useEffect, useRef, type CSSProperties } from 'react';
import { THEME_KEYS, type Theme } from '../lib/themes';
import { CATEGORIES } from '../types';
import SportIcon from './SportIcon';

interface Floater {
    left: string;
    top: string;
    size: number;
    depth: number;
    rot: number;
    delay: string;
}

// Objets en suspension : la profondeur (depth) règle l'amplitude de l'effet de parallaxe
const FLOATERS: Floater[] = [
    { left: '5%', top: '16%', size: 96, depth: 28, rot: -18, delay: '0s' },
    { left: '82%', top: '9%', size: 72, depth: -20, rot: 22, delay: '-2s' },
    { left: '90%', top: '58%', size: 120, depth: 36, rot: -10, delay: '-4s' },
    { left: '3%', top: '70%', size: 84, depth: -32, rot: 16, delay: '-1s' },
    { left: '46%', top: '90%', size: 64, depth: 16, rot: -28, delay: '-3s' },
    { left: '28%', top: '4%', size: 56, depth: -12, rot: 30, delay: '-5s' },
];

// Le thème par défaut mélange tous les sports ; les autres répètent leur propre objet
const iconFor = (theme: Theme, index: number) =>
    theme === 'default' ? CATEGORIES[index % CATEGORIES.length] : theme;

export default function Scene() {
    const ref = useRef<HTMLDivElement>(null);

    // Les objets se déplacent légèrement en sens inverse de la souris
    useEffect(() => {
        const element = ref.current;
        if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const onMove = (event: PointerEvent) => {
            element.style.setProperty('--mx', String((event.clientX / window.innerWidth - 0.5) * 2));
            element.style.setProperty('--my', String((event.clientY / window.innerHeight - 0.5) * 2));
        };

        window.addEventListener('pointermove', onMove, { passive: true });
        return () => window.removeEventListener('pointermove', onMove);
    }, []);

    return (
        <div className="scene" ref={ref} aria-hidden="true">
            {THEME_KEYS.map((theme) => (
                <div key={theme} className={`scene-layer scene-${theme}`}>
                    {FLOATERS.map((floater, index) => (
                        <span
                            key={index}
                            className="floater"
                            style={
                                {
                                    left: floater.left,
                                    top: floater.top,
                                    '--size': floater.size,
                                    '--depth': floater.depth,
                                    '--rot': `${floater.rot}deg`,
                                } as CSSProperties
                            }
                        >
                            <span className="floater-icon" style={{ animationDelay: floater.delay }}>
                                <SportIcon sport={iconFor(theme, index)} />
                            </span>
                        </span>
                    ))}
                </div>
            ))}
        </div>
    );
}