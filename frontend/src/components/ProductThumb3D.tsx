import { useEffect } from 'react';

interface ProductThumb3DProps {
    src: string;
    alt: string;
}

export default function ProductThumb3D({ src, alt }: ProductThumb3DProps) {
    // La bibliothèque 3D est chargée à part, seulement quand une carte en a besoin
    useEffect(() => {
        void import('@google/model-viewer');
    }, []);

    return (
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
    );
}