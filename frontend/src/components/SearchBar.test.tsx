import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SearchBar from './SearchBar';

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
});

const advance = (ms: number) => {
    act(() => {
        vi.advanceTimersByTime(ms);
    });
};

const input = () => screen.getByRole('searchbox', { name: 'Rechercher un produit' });

describe('SearchBar', () => {
    it('affiche la valeur initiale', () => {
        render(<SearchBar initialValue="football" onSearch={vi.fn()} />);
        expect(input()).toHaveValue('football');
    });

    it('attend 350 ms avant de lancer la recherche', () => {
        const onSearch = vi.fn();
        render(<SearchBar initialValue="" onSearch={onSearch} />);

        fireEvent.change(input(), { target: { value: 'ballon' } });
        advance(349);
        expect(onSearch).not.toHaveBeenCalled();

        advance(1);
        expect(onSearch).toHaveBeenCalledTimes(1);
        expect(onSearch).toHaveBeenCalledWith('ballon');
    });

    it('supprime les espaces autour de la recherche', () => {
        const onSearch = vi.fn();
        render(<SearchBar initialValue="" onSearch={onSearch} />);

        fireEvent.change(input(), { target: { value: '  ballon  ' } });
        advance(350);

        expect(onSearch).toHaveBeenCalledWith('ballon');
    });

    it('regroupe plusieurs frappes rapides en une seule recherche', () => {
        const onSearch = vi.fn();
        render(<SearchBar initialValue="" onSearch={onSearch} />);

        fireEvent.change(input(), { target: { value: 'b' } });
        advance(100);
        fireEvent.change(input(), { target: { value: 'ba' } });
        advance(100);
        fireEvent.change(input(), { target: { value: 'bal' } });
        advance(350);

        expect(onSearch).toHaveBeenCalledTimes(1);
        expect(onSearch).toHaveBeenCalledWith('bal');
    });
});