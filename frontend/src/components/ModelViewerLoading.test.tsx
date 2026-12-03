import { act, render, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeProduct } from '../test/fixtures';
import ProductPage from '../pages/ProductPage';
import ProductThumb3D from './ProductThumb3D';

const { fetchProductMock, addItemMock, clearErrorMock } = vi.hoisted(() => ({
    fetchProductMock: vi.fn(),
    addItemMock: vi.fn(),
    clearErrorMock: vi.fn(),
}));

vi.mock('@google/model-viewer', () => ({}));
vi.mock('../api/products', () => ({
    fetchProduct: fetchProductMock,
}));
vi.mock('../context/useCart', () => ({
    useCart: () => ({
        cart: null,
        addItem: addItemMock,
        error: null,
        clearError: clearErrorMock,
    }),
}));

class ImmediateIntersectionObserver implements IntersectionObserver {
    readonly root: Element | Document | null = null;
    readonly rootMargin = '0px';
    readonly scrollMargin = '0px';
    readonly thresholds: ReadonlyArray<number> = [];
    private readonly callback: IntersectionObserverCallback;

    constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
    }

    observe(target: Element) {
        const bounds = target.getBoundingClientRect();
        const entry: IntersectionObserverEntry = {
            time: performance.now(),
            target,
            rootBounds: null,
            boundingClientRect: bounds,
            intersectionRect: bounds,
            isIntersecting: true,
            intersectionRatio: 1,
        };

        this.callback([entry], this);
    }

    unobserve() {}

    disconnect() {}

    takeRecords() {
        return [];
    }
}

const getViewer = (container: HTMLElement, src: string) =>
    Array.from(container.querySelectorAll('model-viewer')).find(
        (viewer) => viewer.getAttribute('src') === src
    );

beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', ImmediateIntersectionObserver);
    fetchProductMock.mockResolvedValue(
        makeProduct({
            model3D: 'https://example.supabase.co/models/product.glb',
        })
    );
    addItemMock.mockResolvedValue(true);
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('modèles 3D', () => {
    it('démarre les modèles en attente après load et error, dans l’ordre FIFO', async () => {
        const sources = [
            '/models/one.glb',
            '/models/two.glb',
            '/models/three.glb',
            '/models/four.glb',
        ];
        const { container } = render(
            <>
                {sources.map((src) => (
                    <ProductThumb3D key={src} src={src} alt={src} />
                ))}
            </>
        );

        await waitFor(() => {
            expect(container.querySelectorAll('model-viewer')).toHaveLength(2);
        });
        expect(getViewer(container, sources[0])).toBeTruthy();
        expect(getViewer(container, sources[1])).toBeTruthy();
        expect(getViewer(container, sources[2])).toBeUndefined();
        expect(getViewer(container, sources[3])).toBeUndefined();

        await act(async () => {
            getViewer(container, sources[0])?.dispatchEvent(new Event('load'));
        });
        await waitFor(() => {
            expect(getViewer(container, sources[2])).toBeTruthy();
        });
        expect(getViewer(container, sources[3])).toBeUndefined();

        await act(async () => {
            getViewer(container, sources[1])?.dispatchEvent(new Event('error'));
        });
        await waitFor(() => {
            expect(getViewer(container, sources[3])).toBeTruthy();
        });
    });

    it('libère l’ancienne réservation quand la source du composant change', async () => {
        const secondSrc = '/models/second.glb';
        const queuedSrc = '/models/queued.glb';
        const replacementSrc = '/models/replacement.glb';
        const renderThumbs = (firstSrc: string) => (
            <>
                <ProductThumb3D src={firstSrc} alt="Premier modèle" />
                <ProductThumb3D src={secondSrc} alt="Second modèle" />
                <ProductThumb3D src={queuedSrc} alt="Modèle en file" />
            </>
        );
        const { container, rerender } = render(
            renderThumbs('/models/old.glb')
        );

        await waitFor(() => {
            expect(container.querySelectorAll('model-viewer')).toHaveLength(2);
        });

        rerender(renderThumbs(replacementSrc));

        await waitFor(() => {
            expect(getViewer(container, queuedSrc)).toBeTruthy();
        });
        expect(getViewer(container, '/models/old.glb')).toBeUndefined();
        expect(getViewer(container, replacementSrc)).toBeUndefined();

        await act(async () => {
            getViewer(container, secondSrc)?.dispatchEvent(new Event('load'));
        });
        await waitFor(() => {
            expect(getViewer(container, replacementSrc)).toBeTruthy();
        });
    });

    it('affiche dans la fiche le GLB du produit et révèle le modèle au load', async () => {
        const src = 'https://example.supabase.co/models/product.glb';
        const { container } = render(
            <MemoryRouter initialEntries={['/products/product-id']}>
                <Routes>
                    <Route
                        path="/products/:id"
                        element={<ProductPage />}
                    />
                </Routes>
            </MemoryRouter>
        );

        await waitFor(() => {
            expect(getViewer(container, src)).toBeTruthy();
        });

        const viewer = getViewer(container, src);
        expect(viewer).toBeTruthy();
        if (!viewer) throw new Error('Le visualiseur produit ne s’est pas monté.');
        expect(viewer).toHaveStyle({ visibility: 'hidden' });

        await act(async () => {
            viewer?.dispatchEvent(new Event('load'));
        });

        await waitFor(() => {
            expect(getViewer(container, src)).toHaveStyle({
                visibility: 'visible',
            });
        });
    });
});
