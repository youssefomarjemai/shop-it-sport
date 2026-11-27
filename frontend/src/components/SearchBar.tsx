import { useEffect, useState } from 'react';

interface Props {
    initialValue: string;
    onSearch: (value: string) => void;
}

export default function SearchBar({ initialValue, onSearch }: Props) {
    const [value, setValue] = useState(initialValue);

    useEffect(() => {
        const timer = setTimeout(() => onSearch(value.trim()), 350);
        return () => clearTimeout(timer);
    }, [value, onSearch]);

    return (
        <input
            type="search"
            className="input search-input"
            placeholder="Rechercher un produit..."
            aria-label="Rechercher un produit"
            value={value}
            onChange={(event) => setValue(event.target.value)}
        />
    );
}