
import { useEffect, useRef, useState } from 'react';
import { useQueuedModelViewer } from '../hooks/useQueuedModelViewer';

interface Hologram3DProps {
    src: string;
    alt: string;
    poster?: string;
}

export default function Hologram3D({ src, alt, poster }: Hologram3DProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);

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

    const { status, onLoad, onError } = useQueuedModelViewer(
        src,
        isVisible
    );

    return (
        <div ref={containerRef} className="holo">
            {(status === 'loading' || status === 'loaded') && (
                <model-viewer
                    key={src}
                    class="holo-model"
                    src={src}
                    alt={`Modèle 3D : ${alt}`}
                    poster={poster}
                    auto-rotate
                    camera-controls
                    disable-zoom
                    interaction-prompt="none"
                    shadow-intensity="0"
                    exposure="1.1"
                    loading="eager"
                    onLoad={onLoad}
                    onError={onError}
                    style={{
                        visibility: status === 'loaded' ? 'visible' : 'hidden',
                    }}
                />
            )}
            {status !== 'loaded' && (
                poster && status !== 'error' ? (
                    <img
                        className="card-model-placeholder"
                        src={poster}
                        alt={alt}
                        width="800"
                        height="800"
                        loading="eager"
                        decoding="async"
                        style={{
                            position: 'absolute',
                            inset: 0,
                            height: '100%',
                            objectFit: 'cover',
                        }}
                    />
                ) : (
                    <div
                        className="card-model-placeholder"
                        style={{ position: 'absolute', inset: 0 }}
                    >
                        {status === 'error'
                            ? 'Modèle 3D indisponible'
                            : 'Chargement du modèle 3D…'}
                    </div>
                )
            )}

            <div className="holo-beam" aria-hidden="true" />
            <div className="holo-base" aria-hidden="true" />

            {status !== 'error' && (
                <p className="holo-hint">Glisse pour faire tourner</p>
            )}
        </div>
    );
}
