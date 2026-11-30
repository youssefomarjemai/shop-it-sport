import { act, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchOrder } from '../api/payments';
import { makeApiError, makeOrder } from '../test/fixtures';
import ConfirmationPage from './ConfirmationPage';

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock('../context/useCart', () => ({ useCart: () => ({ refresh }) }));
vi.mock('../api/payments');

const ORDER_ID = '6b0bcf65e4da323de78a0c04';

const renderConfirmation = () =>
    render(
        <MemoryRouter initialEntries={[`/confirmation/${ORDER_ID}`]}>
            <Routes>
                <Route path="confirmation/:orderId" element={<ConfirmationPage />} />
            </Routes>
        </MemoryRouter>
    );

beforeEach(() => {
    vi.resetAllMocks();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('ConfirmationPage', () => {
    it('affiche le récapitulatif d’une commande payée et rafraîchit le panier', async () => {
        vi.mocked(fetchOrder).mockResolvedValue(makeOrder());
        renderConfirmation();

        expect(
            await screen.findByRole('heading', { name: 'Merci pour votre commande !' })
        ).toBeInTheDocument();
        expect(fetchOrder).toHaveBeenCalledWith(ORDER_ID);
        expect(screen.getByText('E78A0C04')).toBeInTheDocument(); // 8 derniers caractères
        expect(screen.getByText(/Ballon de football/)).toBeInTheDocument();
        expect(screen.getByText('Total payé')).toBeInTheDocument();
        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    });

    it('informe que le paiement a été refusé', async () => {
        vi.mocked(fetchOrder).mockResolvedValue(makeOrder({ status: 'failed' }));
        renderConfirmation();

        expect(await screen.findByRole('heading', { name: 'Paiement non abouti' })).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent('refusé');
        expect(screen.getByRole('link', { name: 'Retourner au panier' })).toHaveAttribute(
            'href',
            '/cart'
        );
        expect(refresh).not.toHaveBeenCalled();
    });

    it('signale une commande introuvable', async () => {
        vi.mocked(fetchOrder).mockRejectedValue(makeApiError(404, 'Commande introuvable'));
        renderConfirmation();

        expect(await screen.findByRole('heading', { name: 'Commande introuvable' })).toBeInTheDocument();
    });

    it('attend la confirmation du webhook puis affiche le résultat', async () => {
        vi.useFakeTimers();
        vi.mocked(fetchOrder)
            .mockResolvedValueOnce(makeOrder({ status: 'pending' }))
            .mockResolvedValueOnce(makeOrder());
        renderConfirmation();

        await act(async () => {
            await vi.advanceTimersByTimeAsync(0);
        });
        expect(screen.getByText(/Confirmation de votre paiement en cours/)).toBeInTheDocument();

        await act(async () => {
            await vi.advanceTimersByTimeAsync(1500);
        });
        expect(screen.getByRole('heading', { name: 'Merci pour votre commande !' })).toBeInTheDocument();
        expect(fetchOrder).toHaveBeenCalledTimes(2);
    });

    it('propose de vérifier à nouveau si la confirmation tarde trop', async () => {
        vi.useFakeTimers();
        vi.mocked(fetchOrder).mockResolvedValue(makeOrder({ status: 'pending' }));
        renderConfirmation();

        await act(async () => {
            await vi.advanceTimersByTimeAsync(30000);
        });

        expect(screen.getByText(/tarde/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Vérifier à nouveau' })).toBeInTheDocument();
    });
});