
import { useEffect, useState } from 'react';
import { THEME_KEYS, type Theme } from '../lib/themes';

const currentTheme = (): Theme => {
    const value = document.documentElement.dataset.sport as Theme | undefined;

    return value && THEME_KEYS.includes(value)
        ? value
        : 'default';
};

export default function SceneVideo() {
    const [theme, setTheme] = useState<Theme>(currentTheme);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const observer = new MutationObserver(() => {
            setTheme(currentTheme());
            setFailed(false);
        });

        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-sport'],
        });

        return () => observer.disconnect();
    }, []);

    if (failed) return null;

    return (
        <div className="scene-video" aria-hidden="true">
            <video
                key={theme}
                src={`/videos/sports/${theme}.mp4`}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                onError={() => {
                    console.error(
                        'Impossible de charger la vidéo :',
                        `/videos/sports/${theme}.mp4`
                    );
                    setFailed(true);
                }}
            />
        </div>
    );
}
