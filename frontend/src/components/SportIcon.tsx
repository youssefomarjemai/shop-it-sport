import type { Category } from '../types';

interface Props {
    sport: Category;
    className?: string;
}

function Shapes({ sport }: { sport: Category }) {
    switch (sport) {
        case 'football':
            return (
                <>
                    <circle className="paper" cx="50" cy="50" r="44" />
                    <circle className="stroke-ink" cx="50" cy="50" r="44" strokeWidth="2.5" />
                    <polygon className="ink" points="50,35 64.27,45.36 58.82,62.13 41.18,62.13 35.73,45.36" />
                    <path
                        className="stroke-ink"
                        d="M50 35 V14 M64.27 45.36 L84.24 38.88 M58.82 62.13 L71.16 79.12 M41.18 62.13 L28.84 79.12 M35.73 45.36 L15.76 38.88"
                        strokeWidth="2"
                        strokeLinecap="round"
                    />
                    <g className="ink">
                        <polygon points="0,-8 7.61,-2.47 4.7,6.47 -4.7,6.47 -7.61,-2.47" transform="translate(69.98 22.49) rotate(36)" />
                        <polygon points="0,-8 7.61,-2.47 4.7,6.47 -4.7,6.47 -7.61,-2.47" transform="translate(82.34 60.51) rotate(108)" />
                        <polygon points="0,-8 7.61,-2.47 4.7,6.47 -4.7,6.47 -7.61,-2.47" transform="translate(50 84) rotate(180)" />
                        <polygon points="0,-8 7.61,-2.47 4.7,6.47 -4.7,6.47 -7.61,-2.47" transform="translate(17.66 60.51) rotate(252)" />
                        <polygon points="0,-8 7.61,-2.47 4.7,6.47 -4.7,6.47 -7.61,-2.47" transform="translate(30.02 22.49) rotate(324)" />
                    </g>
                </>
            );
        case 'running':
            return (
                <>
                    <path
                        className="accent"
                        d="M8 72 V38 Q8 32 14 32 L30 30 Q34 36 40 38 L46 28 Q50 24 54 28 L60 38 Q64 44 72 47 L88 56 Q95 60 95 67 V72 Z"
                    />
                    <path
                        className="accent2"
                        d="M6 72 H94 Q98 72 96 78 Q93 84 86 84 H14 Q6 84 6 78 Z"
                    />
                    <path className="paper" opacity="0.85" d="M14 62 Q40 52 70 62 L72 66 Q40 58 14 68 Z" />
                    <path
                        className="stroke-ink"
                        d="M50 33 L56 37 M46 38 L52 42 M43 43 L49 47"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                    />
                    <path className="stroke-ink" d="M10 76 H92" strokeWidth="1.4" opacity="0.4" />
                </>
            );
        case 'fitness':
            return (
                <>
                    <rect className="accent" x="6" y="26" width="12" height="48" rx="4" />
                    <rect className="accent2" x="20" y="33" width="10" height="34" rx="3" />
                    <rect className="paper" x="30" y="45" width="40" height="10" rx="3" />
                    <rect className="accent2" x="70" y="33" width="10" height="34" rx="3" />
                    <rect className="accent" x="82" y="26" width="12" height="48" rx="4" />
                </>
            );
        case 'natation':
            return (
                <>
                    <path
                        className="stroke-accent2"
                        d="M14 48 C2 46 2 58 14 56 M86 48 C98 46 98 58 86 56"
                        strokeWidth="5"
                        strokeLinecap="round"
                    />
                    <ellipse className="accent" cx="30" cy="52" rx="18" ry="15" opacity="0.35" />
                    <ellipse className="accent" cx="70" cy="52" rx="18" ry="15" opacity="0.35" />
                    <ellipse className="stroke-accent" cx="30" cy="52" rx="18" ry="15" strokeWidth="5" />
                    <ellipse className="stroke-accent" cx="70" cy="52" rx="18" ry="15" strokeWidth="5" />
                    <path className="stroke-accent" d="M48 50 Q50 46 52 50" strokeWidth="5" />
                    <path
                        className="stroke-paper"
                        d="M20 46 Q24 40 31 41 M60 46 Q64 40 71 41"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        opacity="0.7"
                    />
                </>
            );
        case 'raquette':
            return (
                <>
                    <ellipse className="stroke-accent" cx="50" cy="34" rx="24" ry="30" strokeWidth="6" />
                    <path
                        className="stroke-paper"
                        d="M38 11V57 M50 7V61 M62 11V57 M32 18H68 M30 26H70 M29 34H71 M30 42H70 M32 50H68"
                        strokeWidth="1.2"
                        opacity="0.7"
                    />
                    <path
                        className="stroke-accent2"
                        d="M38 60 L47 74 M62 60 L53 74"
                        strokeWidth="5"
                        strokeLinecap="round"
                    />
                    <rect className="accent2" x="45" y="72" width="10" height="24" rx="4" />
                    <path
                        className="stroke-ink"
                        d="M45 80 L55 77 M45 86 L55 83 M45 92 L55 89"
                        strokeWidth="1.5"
                        opacity="0.5"
                    />
                    <circle className="accent2" cx="80" cy="82" r="10" />
                    <path className="stroke-paper" d="M72 76 Q80 82 72 90 M88 76 Q80 82 88 90" strokeWidth="1.6" />
                </>
            );
        case 'accessoires':
            return (
                <>
                    <rect className="accent2" x="40" y="6" width="20" height="12" rx="3" />
                    <rect className="paper" x="43" y="18" width="14" height="8" />
                    <rect className="accent" x="30" y="26" width="40" height="68" rx="12" />
                    <rect className="paper" x="30" y="50" width="40" height="22" opacity="0.85" />
                    <path
                        className="stroke-ink"
                        d="M38 58 H62 M38 65 H54"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        opacity="0.6"
                    />
                    <path
                        className="stroke-paper"
                        d="M38 34 V88"
                        strokeWidth="3"
                        strokeLinecap="round"
                        opacity="0.4"
                    />
                </>
            );
    }
}

export default function SportIcon({ sport, className = '' }: Props) {
    return (
        <svg
            className={`sport-icon ${className}`.trim()}
            viewBox="0 0 100 100"
            aria-hidden="true"
            focusable="false"
        >
            <Shapes sport={sport} />
        </svg>
    );
}