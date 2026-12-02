
import { useEffect, useRef, useState } from 'react';

interface ProductThumb3DProps {
    src: string;
    alt: string;
}

export default function ProductThumb3D({
    src,
    alt,
}: ProductThumb3DProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);
    const [isLoaded, setIsLoaded] = useState(false);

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

    useEffect(() => {
        if (!isVisible || isLoaded) return;

        let cancelled = false;

        import('@google/model-viewer')
            .then(() => {
                if (!cancelled) {
                    setIsLoaded(true);
                }
            })
            .catch((error) => {
                console.error(
                    'Erreur de chargement du modèle 3D :',
                    error
                );
            });

        return () => {
            cancelled = true;
        };
    }, [isVisible, isLoaded]);

    return (
        <div
            ref={containerRef}
            className="card-model-container"
        >
            {isVisible && isLoaded ? (
                <model-viewer
                    class="card-model"
                    src={src}
                    alt={`Modèle 3D : ${alt}`}
                    camera-controls
                    disable-zoom
                    interaction-prompt="none"
                    shadow-intensity="0"
                    exposure="1.1"
                    loading="lazy"
                    touch-action="pan-y"
                />
            ) : (
                <span className="card-model-placeholder">
                    {alt}
                </span>
            )}
        </div>
    );
}
