
import { useEffect, useState } from 'react';
import { fetchSports, type Sport } from '../api/sports';

const API_BASE = (
    import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/$/, '');

const API_ORIGIN = API_BASE.replace(/\/api$/, '');

const OPTIMIZED_VIDEOS: Record<string, string> = {
    default: '/videos/sports/default-optimized.mp4',
    football: '/videos/sports/football-optimized.mp4',
    running: '/videos/sports/running-optimized.mp4',
    fitness: '/videos/sports/fitness-optimized.mp4',
    natation: '/videos/sports/natation-optimized.mp4',
    tennis: '/videos/sports/tennis-optimized.mp4',
    accessoires: '/videos/sports/accessoires-optimized.mp4',
};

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

    const [videoEnabled, setVideoEnabled] = useState(() => {
        if (typeof window === 'undefined' || !window.matchMedia) {
            return true;
        }

        return !window.matchMedia('(max-width: 700px)').matches;
    });

    useEffect(() => {
        if (!window.matchMedia) return;

        const media = window.matchMedia('(max-width: 700px)');

        const updateVideoEnabled = () => {
            setVideoEnabled(!media.matches);
        };

        media.addEventListener('change', updateVideoEnabled);

        return () => {
            media.removeEventListener('change', updateVideoEnabled);
        };
    }, []);

    useEffect(() => {
        if (!videoEnabled) return;

        let active = true;

        fetchSports()
            .then((data) => {
                if (active) {
                    setSports(data);
                }
            })
            .catch((error) => {
                console.error(
                    'Impossible de charger les vidéos :',
                    error
                );
            });

        return () => {
            active = false;
        };
    }, [videoEnabled]);

    useEffect(() => {
        const observer = new MutationObserver(() => {
            setTheme(currentTheme());
            setFailed(false);
        });

        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-sport'],
        });

        return () => {
            observer.disconnect();
        };
    }, []);

    const dynamicSport = sports.find(
        (sport) => sport.slug === theme
    );

    const videoSrc = dynamicSport
        ? resolveVideoUrl(dynamicSport.videoUrl)
        : OPTIMIZED_VIDEOS[theme] || OPTIMIZED_VIDEOS.default;

    if (!videoEnabled || failed || !videoSrc) {
        return null;
    }

    return (
        <div className="scene-video" aria-hidden="true">
            <video
                key={videoSrc}
                src={videoSrc}
                autoPlay
                muted
                loop
                playsInline
                preload="none"
                onError={() => {
                    console.error(
                        'Impossible de charger la vidéo :',
                        videoSrc
                    );
                    setFailed(true);
                }}
            />
        </div>
    );
}
