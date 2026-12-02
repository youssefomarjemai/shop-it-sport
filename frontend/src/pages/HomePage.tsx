
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchProducts } from '../api/products';
import { getErrorMessage } from '../api/client';
import CategoryFilter from '../components/CategoryFilter';
import Pagination from '../components/Pagination';
import ProductCard from '../components/ProductCard';
import SearchBar from '../components/SearchBar';
import { useCart } from '../context/useCart';
import { CATEGORIES, type Category, type PaginatedProducts } from '../types';
import { useSportTheme } from '../hooks/useSportTheme';
import { fetchSports } from '../api/sports';
import type { Sport } from '../api/sports';

const PAGE_SIZE = 8;

interface FetchResult {
    key: string;
    data?: PaginatedProducts;
    error?: string;
}

export default function HomePage() {
    const { error: cartError, clearError } = useCart();
    const [params, setParams] = useSearchParams();
    const [sports, setSports] = useState<Sport[]>([]);

    useEffect(() => {
        let cancelled = false;

        fetchSports()
            .then((data) => {
                if (!cancelled) {
                    setSports(data);
                }
            })
            .catch((error) => {
                console.error('Erreur de chargement des sports :', error);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const categoryOptions = [
        ...CATEGORIES.map((category) => ({
            value: category,
            label: category.charAt(0).toUpperCase() + category.slice(1),
        })),
        ...sports
            .filter(
                (sport) =>
                    !CATEGORIES.includes(
                        sport.slug as typeof CATEGORIES[number]
                    )
            )
            .map((sport) => ({
                value: sport.slug,
                label: sport.name,
            })),
    ];

    // Les filtres vivent dans l'adresse pour permettre le partage,
    // le retour navigateur et le rechargement de la page.
    const requestedCategory = params.get('category') ?? '';

    const category: Category | '' =
        requestedCategory === '' ||
            CATEGORIES.includes(requestedCategory as typeof CATEGORIES[number]) ||
            sports.some((sport) => sport.slug === requestedCategory)
            ? requestedCategory
            : '';
    const search = params.get('search') ?? '';
    const page = Math.max(1, Number(params.get('page')) || 1);

    const requestKey = `${category}|${search}|${page}`;

    useSportTheme(category || 'default');

    const [result, setResult] = useState<FetchResult | null>(null);

    const updateParams = useCallback(
        (changes: Record<string, string>) => {
            setParams(
                (previous) => {
                    const next = new URLSearchParams(previous);

                    Object.entries(changes).forEach(([key, value]) => {
                        if (value) {
                            next.set(key, value);
                        } else {
                            next.delete(key);
                        }
                    });

                    return next;
                },
                { replace: true }
            );
        },
        [setParams]
    );

    useEffect(() => {
        let cancelled = false;

        fetchProducts({
            category,
            search,
            page,
            limit: PAGE_SIZE,
        })
            .then((data) => {
                if (!cancelled) {
                    setResult({
                        key: requestKey,
                        data,
                    });
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setResult({
                        key: requestKey,
                        error: getErrorMessage(err),
                    });
                }
            });

        return () => {
            cancelled = true;
        };
    }, [category, search, page, requestKey]);

    const handleSearch = useCallback(
        (value: string) => {
            if (value === search) return;

            updateParams({
                search: value,
                page: '',
            });
        },
        [search, updateParams]
    );

    const handleCategory = (value: Category | '') => {
        updateParams({
            category: value,
            page: '',
        });
    };

    const handlePage = (value: number) => {
        updateParams({
            page: value === 1 ? '' : String(value),
        });

        window.scrollTo({
            top: 0,
            behavior: 'smooth',
        });
    };

    const loading = result?.key !== requestKey;
    const failure = !loading ? result?.error : undefined;
    const data = result?.data;

    return (
        <section>
            <h1>Catalogue</h1>

            <div className="toolbar">
                <SearchBar
                    initialValue={search}
                    onSearch={handleSearch}
                />

                <CategoryFilter
                    value={category}
                    onChange={handleCategory}
                    categories={categoryOptions}
                />
            </div>

            {cartError && (
                <p className="alert error" role="alert">
                    {cartError}{' '}
                    <button
                        className="link-button"
                        onClick={clearError}
                    >
                        Fermer
                    </button>
                </p>
            )}

            {failure && (
                <p className="alert error" role="alert">
                    Erreur : {failure}
                </p>
            )}

            {!data && !failure && (
                <p className="muted">
                    Chargement du catalogue...
                </p>
            )}

            {data && !failure && (
                <>
                    <p className="muted" aria-live="polite">
                        {data.total} produit{data.total > 1 ? 's' : ''}
                    </p>

                    {data.data.length === 0 ? (
                        <p className="alert">
                            Aucun produit ne correspond à votre recherche.{' '}
                            {page > 1 && (
                                <button
                                    className="link-button"
                                    onClick={() => handlePage(1)}
                                >
                                    Revenir à la première page
                                </button>
                            )}
                        </p>
                    ) : (
                        <div
                            className={`grid${loading ? ' is-loading' : ''}`}
                            aria-busy={loading}
                        >
                            {data.data.map((product) => (
                                <ProductCard
                                    key={product._id}
                                    product={product}
                                />
                            ))}
                        </div>
                    )}

                    <Pagination
                        page={data.page}
                        totalPages={data.totalPages}
                        onChange={handlePage}
                    />
                </>
            )}
        </section>
    );
}
