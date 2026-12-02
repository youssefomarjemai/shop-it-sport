
import { NavLink, Outlet } from 'react-router-dom';
import { useCart } from '../context/useCart';
import Scene from './Scene';
import SceneVideo from './SceneVideo';

export default function Layout() {
    const { totalItems } = useCart();

    return (
        <>
            <header className="site-header">
                <NavLink to="/" className="brand">
                    Shop-It Sport
                </NavLink>

                <nav aria-label="Navigation principale">
                    <NavLink to="/" end>
                        Catalogue
                    </NavLink>

                    <NavLink
                        to="/cart"
                        className="cart-link"
                        aria-label={`Panier, ${totalItems} article(s)`}
                    >
                        <svg
                            className="cart-icon"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M3 3h2l2.4 11.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 1.9-1.4L22 7H6" />
                            <circle cx="10" cy="20" r="1.5" />
                            <circle cx="18" cy="20" r="1.5" />
                        </svg>

                        <span className="cart-label">Panier</span>

                        {totalItems > 0 && (
                            <span className="cart-count" key={totalItems}>
                                {totalItems > 99 ? '99+' : totalItems}
                            </span>
                        )}
                    </NavLink>
                </nav>
            </header>

            <main className="container">
                <Outlet />
            </main>

            <Scene />
            <SceneVideo />

            <footer className="site-footer">
                Shop-It Sport : projet de workshop, paiements en mode test uniquement
            </footer>
        </>
    );
}
