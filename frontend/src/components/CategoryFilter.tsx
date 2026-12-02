
interface CategoryOption {
    value: string;
    label: string;
}

interface Props {
    value: string;
    onChange: (category: string) => void;
    categories: CategoryOption[];
}

export default function CategoryFilter({
    value,
    onChange,
    categories,
}: Props) {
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

            {categories.map((category) => (
                <button
                    key={category.value}
                    type="button"
                    className="chip"
                    aria-pressed={value === category.value}
                    onClick={() => onChange(category.value)}
                >
                    {category.label}
                </button>
            ))}
        </div>
    );
}
