interface Props {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, onChange }: Props) {
    if (totalPages <= 1) return null;

    return (
        <nav className="pagination" aria-label="Pagination">
            <button className="btn secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
                Précédent
            </button>
            <span className="muted">
                Page {page} sur {totalPages}
            </span>
            <button
                className="btn secondary"
                disabled={page >= totalPages}
                onClick={() => onChange(page + 1)}
            >
                Suivant
            </button>
        </nav>
    );
}