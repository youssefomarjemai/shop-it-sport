
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { fetchSports, type Sport } from '../api/sports';
import { fetchProducts } from '../api/products';
import { getErrorMessage } from '../api/client';

import ProductCard from '../components/ProductCard';
import Pagination from '../components/Pagination';
import { useSportTheme } from '../hooks/useSportTheme';

import type { PaginatedProducts } from '../types';

const PAGE_SIZE = 8;

const LEGACY_SPORTS = [
    { name: 'Football', slug: 'football' },
    { name: 'Tennis', slug: 'tennis' },
    { name: 'Natation', slug: 'natation' },
    { name: 'Running', slug: 'running' },
    { name: 'Fitness', slug: 'fitness' },
    { name: 'Accessoires', slug: 'accessoires' },
];

interface ProductsState {
    key: string;
    data: PaginatedProducts | null;
    error: string;
}

export default function DynamicSportPage() {
    const { slug } = useParams<{ slug: string }>();

    const [sports, setSports] = useState<Sport[]>([]);
    const [sportsLoaded, setSportsLoaded] = useState(false);
    const [sportsError, setSportsError] = useState('');

    const [productsState, setProductsState] = useState<ProductsState>({
        key: '',
        data: null,
        error: '',
    });

    const [pageState, setPageState] = useState({
        slug: slug ?? '',
        page: 1,
    });

    const sport = sports.find((item) => item.slug === slug);
    const sportSlug = sport?.slug ?? '';

    const page = pageState.slug === (slug ?? '')
        ? pageState.page
        : 1;

    const requestKey = `${sportSlug}:${page}`;

    const products = productsState.key === requestKey
        ? productsState.data
        : null;

    const productsError = productsState.key === requestKey
        ? productsState.error
        : '';

    const loading = Boolean(sportSlug) && productsState.key !== requestKey;

    const dynamicSports = sports.filter(
        (item) => !LEGACY_SPORTS.some((legacy) => legacy.slug === item.slug)
    );

    useSportTheme(sportSlug || 'default');

    useEffect(() => {
        let cancelled = false;

        fetchSports()
            .then((data) => {
                if (!cancelled) setSports(data);
            })
            .catch((err) => {
                if (!cancelled) {
                    setSportsError(getErrorMessage(err));
                }
            })
            .finally(() => {
                if (!cancelled) setSportsLoaded(true);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (!sportSlug) return;

        let cancelled = false;

        fetchProducts({
            category: sportSlug,
            page,
            limit: PAGE_SIZE,
        })
            .then((data) => {
                if (!cancelled) {
                    setProductsState({
                        key: requestKey,
                        data,
                        error: '',
                    });
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setProductsState({
                        key: requestKey,
                        data: null,
                        error: getErrorMessage(err),
                    });
                }
            });

        return () => {
            cancelled = true;
        };
    }, [sportSlug, page, requestKey]);

    const handlePageChange = (nextPage: number) => {
        setPageState({
            slug: slug ?? '',
            page: nextPage,
        });
    };

    if (!sportsLoaded) {
        return <p className="muted">Chargement de la catégorie...</p>;
    }

    if (!sport) {
        return (
            <section className="dynamic-sport-layout">
                <aside className="sports-sidebar">
                    <h2>Nos sports</h2>

                    {LEGACY_SPORTS.map((item) => (
                        <Link
                            key={item.slug}
                            to={`/?category=${item.slug}`}
                            className="sports-sidebar-link"
                        >
                            {item.name}
                        </Link>
                    ))}

                    {dynamicSports.map((item) => (
                        <Link
                            key={item._id}
                            to={`/sports/${item.slug}`}
                            className="sports-sidebar-link"
                        >
                            {item.name}
                        </Link>
                    ))}
                </aside>

                <div className="dynamic-sport-content">
                    <h1>Catégorie introuvable</h1>
                    <p className="muted">
                        Cette catégorie n'existe pas ou a été supprimée.
                    </p>

                    {sportsError && (
                        <p className="alert error">{sportsError}</p>
                    )}

                    <Link to="/" className="btn">
                        Retour au catalogue
                    </Link>
                </div>
            </section>
        );
    }

    return (
        <section className="dynamic-sport-layout">
            <aside className="sports-sidebar">
                <h2>Nos sports</h2>

                <p className="sports-sidebar-subtitle">
                    Découvrez nos catégories
                </p>

                {LEGACY_SPORTS.map((item) => (
                    <Link
                        key={item.slug}
                        to={`/?category=${item.slug}`}
                        className="sports-sidebar-link"
                    >
                        {item.name}
                    </Link>
                ))}

                {dynamicSports.length > 0 && (
                    <>
                        <div className="sports-sidebar-divider" />
                        <span className="sports-sidebar-label">
                            AUTRES SPORTS
                        </span>

                        {dynamicSports.map((item) => (
                            <Link
                                key={item._id}
                                to={`/sports/${item.slug}`}
                                className={`sports-sidebar-link ${item.slug === slug ? 'active' : ''
                                    }`}
                            >
                                {item.name}
                            </Link>
                        ))}
                    </>
                )}
            </aside>

            <div className="dynamic-sport-content">
                <header className="dynamic-sport-hero">
                    <div className="dynamic-sport-hero-content">
                        <span className="dynamic-sport-eyebrow">
                            SHOP-IT SPORT
                        </span>

                        <h1>{sport.name}</h1>
                        <p>{sport.description}</p>

                        <a href="#sport-products" className="btn">
                            Découvrir les produits
                        </a>
                    </div>
                </header>

                <div
                    id="sport-products"
                    className="dynamic-sport-products"
                >
                    <div className="dynamic-sport-heading">
                        <div>
                            <span className="dynamic-sport-eyebrow">
                                NOTRE SÉLECTION
                            </span>

                            <h2>Équipements {sport.name}</h2>

                            <p className="muted">
                                Retrouvez tous les équipements disponibles
                                pour pratiquer votre sport.
                            </p>
                        </div>
                    </div>

                    {productsError && (
                        <p className="alert error" role="alert">
                            {productsError}
                        </p>
                    )}

                    {loading && (
                        <p className="muted">Chargement des produits...</p>
                    )}

                    {!loading && !productsError && products && (
                        <>
                            <p className="muted">
                                {products.total} produit
                                {products.total > 1 ? 's' : ''}
                            </p>

                            {products.data.length === 0 ? (
                                <div className="dynamic-sport-empty">
                                    <h3>La sélection arrive bientôt !</h3>
                                    <p className="muted">
                                        Aucun produit n'est encore disponible
                                        dans cette catégorie.
                                    </p>
                                    <Link to="/" className="btn">
                                        Explorer le catalogue
                                    </Link>
                                </div>
                            ) : (
                                <div className="grid">
                                    {products.data.map((product) => (
                                        <ProductCard
                                            key={product._id}
                                            product={product}
                                        />
                                    ))}
                                </div>
                            )}

                            {products.totalPages > 1 && (
                                <Pagination
                                    page={products.page}
                                    totalPages={products.totalPages}
                                    onChange={handlePageChange}
                                />
                            )}
                        </>
                    )}
                </div>
            </div>
        </section>
    );
}
