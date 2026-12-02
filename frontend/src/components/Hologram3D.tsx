import { useEffect } from 'react';

interface Hologram3DProps {
    src: string;
    alt: string;
}

export default function Hologram3D({ src, alt }: Hologram3DProps) {
    // La bibliothèque 3D est chargée à part, seulement quand la page produit en a besoin
    useEffect(() => {
        void import('@google/model-viewer');
    }, []);

    return (
        <div className="holo">
            <model-viewer
                class="holo-model"
                src={src}
                alt={`Modèle 3D : ${alt}`}
                auto-rotate
                camera-controls
                disable-zoom
                interaction-prompt="none"
                shadow-intensity="0"
                exposure="1.1"
            />
            <div className="holo-beam" aria-hidden="true" />
            <div className="holo-base" aria-hidden="true" />
            <p className="holo-hint">Glisse pour faire tourner</p>
        </div>
    );
}