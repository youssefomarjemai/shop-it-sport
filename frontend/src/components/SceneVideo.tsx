
import { useEffect, useState } from 'react';
import { fetchSports, type Sport } from '../api/sports';

const API_BASE = (
    import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/$/, '');

const API_ORIGIN = API_BASE.replace(/\/api$/, '');

const currentTheme = (): string => {
    return document.documentElement.dataset.sport || 'default';
};

function resolveVideoUrl(url?: string): string | undefined {
    if (!url) return undefined;

    if (/^https?:\/\//i.test(url)) {
        return url;
    }

    return `${API_ORIGIN}/${url.replace(/^\/+/, '')}`;
}

export default function SceneVideo() {
    const [theme, setTheme] = useState(currentTheme);
    const [sports, setSports] = useState<Sport[]>([]);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;

        fetchSports()
            .then((data) => {
                if (active) setSports(data);
            })
            .catch((error) => {
                console.error('Impossible de charger les vidéos :', error);
            });

        return () => {
            active = false;
        };
    }, []);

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

    const dynamicSport = sports.find(
        (sport) => sport.slug === theme
    );

    const videoSrc = dynamicSport
        ? resolveVideoUrl(dynamicSport.videoUrl)
        : `/videos/sports/${theme}.mp4`;

    if (failed || !videoSrc) return null;

    return (
        <div className="scene-video" aria-hidden="true">
            <video
                key={videoSrc}
                src={videoSrc}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                onError={() => {
                    console.error('Impossible de charger la vidéo :', videoSrc);
                    setFailed(true);
                }}
            />
        </div>
    );
}
