
import { Suspense, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';

import { useCart } from '../context/useCart';
import { useAuth } from '../context/useAuth';

import Scene from './Scene';
import SceneVideo from './SceneVideo';

export default function Layout() {
    const { totalItems } = useCart();
    const { user, logout } = useAuth();

    const navigate = useNavigate();
    const [accountMenuOpen, setAccountMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
        setAccountMenuOpen(false);
        navigate('/login', { replace: true });
    };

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

                    {user?.role === 'admin' && (
                        <div className="admin-nav-group">
                            <button
                                type="button"
                                className="admin-nav-label"
                                aria-haspopup="true"
                            >
                                Administration
                                <span className="admin-nav-arrow">⌄</span>
                            </button>

                            <div className="admin-nav-links">
                                <NavLink to="/admin">
                                    Gestion des produits
                                </NavLink>
                                <NavLink to="/admin/sports">
                                    Gestion des sports
                                </NavLink>
                            </div>
                        </div>
                    )}

                    {user && (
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
                    )}

                    {user && (
                        <NavLink to="/orders" className="account-orders">
                            Mes commandes
                        </NavLink>
                    )}

                    {user ? (
                        <div className="account-menu">
                            <button
                                type="button"
                                className="account-trigger"
                                aria-label="Ouvrir le menu du compte"
                                aria-expanded={accountMenuOpen}
                                onClick={() =>
                                    setAccountMenuOpen(!accountMenuOpen)
                                }
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <circle cx="12" cy="8" r="4" />
                                    <path d="M4 21a8 8 0 0 1 16 0" />
                                </svg>

                                <span>Mon compte</span>
                            </button>

                            {accountMenuOpen && (
                                <div className="account-dropdown">
                                    <span className="account-name">
                                        {user.name}
                                    </span>

                                    <span className="account-email">
                                        {user.email}
                                    </span>

                                    <button
                                        type="button"
                                        className="logout-button"
                                        onClick={handleLogout}
                                    >
                                        Déconnexion
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <>
                            <NavLink to="/login" className="nav-login">
                                Connexion
                            </NavLink>

                            <NavLink to="/register" className="nav-register">
                                Inscription
                            </NavLink>
                        </>
                    )}
                </nav>
            </header>

            <main className="container">
                <Suspense
                    fallback={
                        <p className="muted page-loading">
                            Chargement de la page...
                        </p>
                    }
                >
                    <Outlet />
                </Suspense>
            </main>

            <Scene />
            <SceneVideo />

            <footer className="site-footer">
                Shop-It Sport : projet de workshop, paiements en mode test uniquement
            </footer>
        </>
    );
}
