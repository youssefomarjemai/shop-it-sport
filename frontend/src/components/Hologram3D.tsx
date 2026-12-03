
import { useEffect, useRef, useState } from 'react';

interface Hologram3DProps {
    src: string;
    alt: string;
}

export default function Hologram3D({ src, alt }: Hologram3DProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);
    const [isReady, setIsReady] = useState(false);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        const element = containerRef.current;
        if (!element) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.disconnect();
                }
            },
            { rootMargin: '300px' }
        );

        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!isVisible) return;

        let cancelled = false;

        import('@google/model-viewer')
            .then(() => {
                if (!cancelled) setIsReady(true);
            })
            .catch((error) => {
                console.error('Erreur bibliothèque 3D :', error);
                if (!cancelled) setHasError(true);
            });

        return () => {
            cancelled = true;
        };
    }, [isVisible]);

    return (
        <div ref={containerRef} className="holo">
            {isVisible && isReady && !hasError ? (
                <model-viewer
                    key={src}
                    class="holo-model"
                    src={src}
                    alt={`Modèle 3D : ${alt}`}
                    auto-rotate
                    camera-controls
                    disable-zoom
                    interaction-prompt="none"
                    shadow-intensity="0"
                    exposure="1.1"
                    loading="lazy"
                    reveal="auto"
                    onLoad={() => setHasError(false)}
                    onError={() => setHasError(true)}
                />
            ) : (
                <div className="card-model-placeholder">
                    {hasError
                        ? 'Modèle 3D indisponible'
                        : 'Chargement du modèle 3D…'}
                </div>
            )}

            <div className="holo-beam" aria-hidden="true" />
            <div className="holo-base" aria-hidden="true" />

            {!hasError && (
                <p className="holo-hint">Glisse pour faire tourner</p>
            )}
        </div>
    );
}
