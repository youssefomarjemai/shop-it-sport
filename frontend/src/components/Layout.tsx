import { NavLink, Outlet } from 'react-router-dom';

export default function Layout() {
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
                    <NavLink to="/cart">Panier</NavLink>
                </nav>
            </header>
            <main className="container">
                <Outlet />
            </main>
            <footer className="site-footer">
                Shop-It Sport : projet de workshop, paiements en mode test uniquement
            </footer>
        </>
    );
}