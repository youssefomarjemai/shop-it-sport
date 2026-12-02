import { useState } from 'react';
import { THEMES, type Theme } from '../lib/themes';

// Bannière en haut du catalogue : image du sport + titre + phrase d'accroche.
// Si l'image est absente, le dégradé aux couleurs du sport reste affiché.
export default function SportHero({ theme }: { theme: Theme }) {
    const info = THEMES[theme];
    const [failed, setFailed] = useState<Record<string, boolean>>({});

    return (
        <header className="hero">
            {!failed[theme] && (
                <img
                    key={theme}
                    className="hero-image"
                    src={`/images/sports/${theme}.jpg`}
                    alt=""
                    onError={() => setFailed((previous) => ({ ...previous, [theme]: true }))}
                />
            )}
            <div className="hero-content" key={`text-${theme}`}>
                <h1>{info.title}</h1>
                <p className="hero-tagline">{info.tagline}</p>
            </div>
        </header>
    );
}