
import { useEffect, useRef, useState } from 'react';
import { useQueuedModelViewer } from '../hooks/useQueuedModelViewer';

interface ProductThumb3DProps {
    src: string;
    alt: string;
    poster?: string;
}

export default function ProductThumb3D({
    src,
    alt,
    poster,
}: ProductThumb3DProps) {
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
            {
                rootMargin: '200px',
            }
        );

        observer.observe(element);

        return () => observer.disconnect();
    }, []);

    const { status, onLoad, onError } = useQueuedModelViewer(
        src,
        isVisible
    );

    return (
        <div
            ref={containerRef}
            className="card-model-container"
        >
            {(status === 'loading' || status === 'loaded') && (
                <model-viewer
                    key={src}
                    class="card-model"
                    src={src}
                    alt={`Modèle 3D : ${alt}`}
                    poster={poster}
                    camera-controls
                    disable-zoom
                    interaction-prompt="none"
                    shadow-intensity="0"
                    exposure="1.1"
                    loading="eager"
                    touch-action="pan-y"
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
                        width="600"
                        height="450"
                        loading="lazy"
                        decoding="async"
                    />
                ) : (
                    <span className="card-model-placeholder">
                        {status === 'error'
                            ? 'Modèle 3D indisponible'
                            : alt}
                    </span>
                )
            )}
        </div>
    );
}
