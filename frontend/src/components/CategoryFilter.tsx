import { CATEGORIES, type Category } from '../types';

interface Props {
    value: Category | '';
    onChange: (category: Category | '') => void;
}

export default function CategoryFilter({ value, onChange }: Props) {
    return (
        <div className="chips" role="group" aria-label="Filtrer par catégorie">
            <button
                type="button"
                className="chip"
                aria-pressed={value === ''}
                onClick={() => onChange('')}
            >
                Tous
            </button>
            {CATEGORIES.map((category) => (
                <button
                    key={category}
                    type="button"
                    className="chip"
                    aria-pressed={value === category}
                    onClick={() => onChange(category)}
                >
                    {category}
                </button>
            ))}
        </div>
    );
}