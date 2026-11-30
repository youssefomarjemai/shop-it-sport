import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeProduct } from '../test/fixtures';
import type { Product } from '../types';
import ProductCard from './ProductCard';

// Le panier est simulé : on vérifie seulement que la carte l'appelle correctement
const { addItem } = vi.hoisted(() => ({ addItem: vi.fn() }));

vi.mock('../context/useCart', () => ({ useCart: () => ({ addItem }) }));

const renderCard = (overrides: Partial<Product> = {}) =>
    render(
        <MemoryRouter>
            <ProductCard product={makeProduct(overrides)} />
        </MemoryRouter>
    );

beforeEach(() => {
    addItem.mockReset();
    addItem.mockResolvedValue(true);
});

describe('ProductCard', () => {
    it('affiche le nom, le prix, la catégorie et la disponibilité', () => {
        renderCard();
        expect(screen.getByRole('heading', { name: 'Ballon de football' })).toBeInTheDocument();
        expect(screen.getByText(/29,99/)).toBeInTheDocument();
        expect(screen.getByText('football')).toBeInTheDocument();
        expect(screen.getByText('En stock')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Ajouter au panier' })).toBeEnabled();
    });

    it('signale qu’il reste peu de stock', () => {
        renderCard({ stock: 3 });
        expect(screen.getByText('Plus que 3 en stock')).toBeInTheDocument();
    });

    it('désactive le bouton en cas de rupture de stock', () => {
        renderCard({ stock: 0 });
        expect(screen.getAllByText('Rupture de stock')).toHaveLength(2);
        expect(screen.getByRole('button', { name: 'Rupture de stock' })).toBeDisabled();
    });

    it('ajoute le produit au panier au clic et le confirme', async () => {
        const user = userEvent.setup();
        renderCard();

        await user.click(screen.getByRole('button', { name: 'Ajouter au panier' }));

        expect(addItem).toHaveBeenCalledWith(makeProduct()._id);
        expect(await screen.findByRole('button', { name: 'Ajouté ✓' })).toBeInTheDocument();
    });

    it('revient à l’état initial si l’ajout échoue', async () => {
        addItem.mockResolvedValue(false);
        const user = userEvent.setup();
        renderCard();

        await user.click(screen.getByRole('button', { name: 'Ajouter au panier' }));

        await waitFor(() =>
            expect(screen.getByRole('button', { name: 'Ajouter au panier' })).toBeEnabled()
        );
        expect(addItem).toHaveBeenCalledTimes(1);
    });

    it('renvoie vers la page détail du produit', () => {
        renderCard();
        expect(screen.getByRole('link', { name: 'Ballon de football' })).toHaveAttribute(
            'href',
            `/products/${makeProduct()._id}`
        );
    });
});