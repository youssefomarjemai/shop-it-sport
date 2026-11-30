import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as cartApi from '../api/cart';
import CartProvider from '../context/CartProvider';
import { makeApiError, makeCart, makeProduct } from '../test/fixtures';
import CartPage from './CartPage';

// Seule l'API est simulée : le vrai CartProvider et la vraie page sont testés ensemble
vi.mock('../api/cart');

const ballon = makeProduct();
const corde = makeProduct({
    _id: '64b7f0c2a1b2c3d4e5f60002',
    name: 'Corde à sauter',
    price: 14.99,
    stock: 2,
});

const renderCartPage = () =>
    render(
        <MemoryRouter>
            <CartProvider>
                <CartPage />
            </CartProvider>
        </MemoryRouter>
    );

const summary = async () => within(await screen.findByLabelText('Récapitulatif'));

beforeEach(() => {
    vi.resetAllMocks();
});

describe('CartPage', () => {
    it('affiche un chargement puis le contenu du panier', async () => {
        vi.mocked(cartApi.fetchCart).mockResolvedValue(makeCart([{ product: ballon, quantity: 2 }]));
        renderCartPage();

        expect(screen.getByText('Chargement du panier...')).toBeInTheDocument();
        expect(await screen.findByRole('link', { name: 'Ballon de football' })).toBeInTheDocument();
    });

    it('affiche les articles, les sous-totaux et le total', async () => {
        vi.mocked(cartApi.fetchCart).mockResolvedValue(
            makeCart([
                { product: ballon, quantity: 2 },
                { product: corde, quantity: 1 },
            ])
        );
        renderCartPage();

        expect(await screen.findByText(/59,98/)).toBeInTheDocument();
        expect(screen.getAllByText(/14,99/)).toHaveLength(2); // prix unitaire et sous-total
        expect(screen.getByText('3 articles')).toBeInTheDocument();
        const total = await summary();
        expect(total.getByText(/74,97/)).toBeInTheDocument();
    });

    it('augmente la quantité et met le total à jour', async () => {
        const user = userEvent.setup();
        vi.mocked(cartApi.fetchCart).mockResolvedValue(makeCart([{ product: ballon, quantity: 2 }]));
        vi.mocked(cartApi.updateCartItem).mockResolvedValue(makeCart([{ product: ballon, quantity: 3 }]));
        renderCartPage();

        await user.click(await screen.findByRole('button', { name: 'Augmenter la quantité' }));

        expect(cartApi.updateCartItem).toHaveBeenCalledWith(ballon._id, 3);
        const total = await summary();
        expect(await total.findByText(/89,97/)).toBeInTheDocument();
    });

    it('désactive « diminuer » à la quantité 1', async () => {
        vi.mocked(cartApi.fetchCart).mockResolvedValue(makeCart([{ product: ballon, quantity: 1 }]));
        renderCartPage();

        expect(await screen.findByRole('button', { name: 'Diminuer la quantité' })).toBeDisabled();
    });

    it('désactive « augmenter » quand le stock est atteint', async () => {
        vi.mocked(cartApi.fetchCart).mockResolvedValue(makeCart([{ product: corde, quantity: 2 }]));
        renderCartPage();

        expect(await screen.findByText('Stock maximal atteint')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Augmenter la quantité' })).toBeDisabled();
    });

    it('retire un article du panier', async () => {
        const user = userEvent.setup();
        vi.mocked(cartApi.fetchCart).mockResolvedValue(makeCart([{ product: ballon, quantity: 2 }]));
        vi.mocked(cartApi.removeCartItem).mockResolvedValue(makeCart([]));
        renderCartPage();

        await user.click(
            await screen.findByRole('button', { name: 'Retirer Ballon de football du panier' })
        );

        expect(cartApi.removeCartItem).toHaveBeenCalledWith(ballon._id);
        expect(await screen.findByText('Votre panier est vide.')).toBeInTheDocument();
    });

    it('vide le panier', async () => {
        const user = userEvent.setup();
        vi.mocked(cartApi.fetchCart).mockResolvedValue(makeCart([{ product: ballon, quantity: 2 }]));
        vi.mocked(cartApi.clearCart).mockResolvedValue(makeCart([]));
        renderCartPage();

        await user.click(await screen.findByRole('button', { name: 'Vider le panier' }));

        expect(cartApi.clearCart).toHaveBeenCalledTimes(1);
        expect(await screen.findByText('Votre panier est vide.')).toBeInTheDocument();
    });

    it('affiche l’erreur de l’API, qu’on peut fermer', async () => {
        const user = userEvent.setup();
        vi.mocked(cartApi.fetchCart).mockResolvedValue(makeCart([{ product: ballon, quantity: 2 }]));
        vi.mocked(cartApi.updateCartItem).mockRejectedValue(
            makeApiError(409, 'Stock insuffisant (disponible : 5)')
        );
        renderCartPage();

        await user.click(await screen.findByRole('button', { name: 'Augmenter la quantité' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Stock insuffisant (disponible : 5)');
        await user.click(screen.getByRole('button', { name: 'Fermer' }));
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('propose de découvrir le catalogue quand le panier est vide', async () => {
        vi.mocked(cartApi.fetchCart).mockResolvedValue(makeCart([]));
        renderCartPage();

        expect(await screen.findByText('Votre panier est vide.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Découvrir le catalogue' })).toHaveAttribute('href', '/');
    });

    it('affiche l’erreur si le panier ne peut pas être chargé', async () => {
        vi.mocked(cartApi.fetchCart).mockRejectedValue(makeApiError(500, 'Erreur serveur'));
        renderCartPage();

        expect(await screen.findByRole('alert')).toHaveTextContent('Erreur serveur');
    });

    it('mène à la page de paiement', async () => {
        vi.mocked(cartApi.fetchCart).mockResolvedValue(makeCart([{ product: ballon, quantity: 2 }]));
        renderCartPage();

        expect(await screen.findByRole('link', { name: 'Passer au paiement' })).toHaveAttribute(
            'href',
            '/checkout'
        );
    });
});