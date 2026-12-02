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
                    <NavLink to="/cart" aria-label={`Panier, ${totalItems} article(s)`}>
                        Panier
                        {totalItems > 0 && <span className="cart-count">{totalItems}</span>}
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