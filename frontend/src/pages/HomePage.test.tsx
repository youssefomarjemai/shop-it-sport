import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchProducts } from '../api/products';
import { makeApiError, makeProduct } from '../test/fixtures';
import type { PaginatedProducts, Product } from '../types';
import HomePage from './HomePage';

const { addItem, clearError } = vi.hoisted(() => ({ addItem: vi.fn(), clearError: vi.fn() }));

vi.mock('../context/useCart', () => ({
    useCart: () => ({ addItem, error: '', clearError }),
}));
vi.mock('../api/products');

const ballon = makeProduct();
const corde = makeProduct({
    _id: '64b7f0c2a1b2c3d4e5f60002',
    name: 'Corde à sauter',
    category: 'fitness',
    price: 14.99,
});

const result = (
    products: Product[],
    extra: Partial<PaginatedProducts> = {}
): PaginatedProducts => ({
    data: products,
    page: 1,
    limit: 8,
    total: products.length,
    totalPages: 1,
    ...extra,
});

const renderHome = (url = '/') =>
    render(
        <MemoryRouter initialEntries={[url]}>
            <HomePage />
        </MemoryRouter>
    );

beforeEach(() => {
    vi.resetAllMocks();
    // jsdom n'implémente pas le défilement de la page
    vi.spyOn(window, 'scrollTo').mockImplementation(() => { });
});

describe('HomePage', () => {
    it('affiche un chargement puis les produits', async () => {
        vi.mocked(fetchProducts).mockResolvedValue(result([ballon, corde]));
        renderHome();

        expect(screen.getByText('Chargement du catalogue...')).toBeInTheDocument();
        expect(await screen.findByRole('heading', { name: 'Ballon de football' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Corde à sauter' })).toBeInTheDocument();
        expect(screen.getByText('2 produits')).toBeInTheDocument();
    });

    it('affiche un message quand aucun produit ne correspond', async () => {
        vi.mocked(fetchProducts).mockResolvedValue(result([]));
        renderHome();

        expect(
            await screen.findByText(/Aucun produit ne correspond à votre recherche/)
        ).toBeInTheDocument();
    });

    it('affiche l’erreur du serveur', async () => {
        vi.mocked(fetchProducts).mockRejectedValue(makeApiError(500, 'Boom'));
        renderHome();

        expect(await screen.findByRole('alert')).toHaveTextContent('Erreur : Boom');
    });

    it('transmet à l’API les filtres présents dans l’adresse', async () => {
        vi.mocked(fetchProducts).mockResolvedValue(result([ballon]));
        renderHome('/?category=football&search=ballon&page=2');

        await waitFor(() =>
            expect(fetchProducts).toHaveBeenCalledWith({
                category: 'football',
                search: 'ballon',
                page: 2,
                limit: 8,
            })
        );
    });

    it('ignore une catégorie inconnue dans l’adresse', async () => {
        vi.mocked(fetchProducts).mockResolvedValue(result([ballon]));
        renderHome('/?category=hack');

        await waitFor(() =>
            expect(fetchProducts).toHaveBeenCalledWith({ category: '', search: '', page: 1, limit: 8 })
        );
    });

    it('filtre par catégorie au clic', async () => {
        const user = userEvent.setup();
        vi.mocked(fetchProducts).mockResolvedValue(result([ballon]));
        renderHome();

        await user.click(screen.getByRole('button', { name: /natation/i }));

        await waitFor(() =>
            expect(fetchProducts).toHaveBeenLastCalledWith({
                category: 'natation',
                search: '',
                page: 1,
                limit: 8,
            })
        );
    });

    it('passe à la page suivante', async () => {
        const user = userEvent.setup();
        vi.mocked(fetchProducts).mockResolvedValue(result([ballon], { total: 12, totalPages: 2 }));
        renderHome();

        expect(await screen.findByText('Page 1 sur 2')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Suivant' }));

        await waitFor(() =>
            expect(fetchProducts).toHaveBeenLastCalledWith({
                category: '',
                search: '',
                page: 2,
                limit: 8,
            })
        );
    });
});