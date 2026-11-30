import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CATEGORIES } from '../types';
import CategoryFilter from './CategoryFilter';

describe('CategoryFilter', () => {
    it('affiche « Tous » et chaque catégorie', () => {
        render(<CategoryFilter value="" onChange={vi.fn()} />);
        expect(screen.getAllByRole('button')).toHaveLength(CATEGORIES.length + 1);
        expect(screen.getByRole('button', { name: 'Tous' })).toBeInTheDocument();
    });

    it('marque la catégorie active', () => {
        render(<CategoryFilter value="running" onChange={vi.fn()} />);
        expect(screen.getByRole('button', { name: 'running' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'Tous' })).toHaveAttribute('aria-pressed', 'false');
    });

    it('marque « Tous » quand aucun filtre n’est actif', () => {
        render(<CategoryFilter value="" onChange={vi.fn()} />);
        expect(screen.getByRole('button', { name: 'Tous' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('notifie la catégorie choisie', async () => {
        const onChange = vi.fn();
        render(<CategoryFilter value="" onChange={onChange} />);

        await userEvent.setup().click(screen.getByRole('button', { name: 'natation' }));

        expect(onChange).toHaveBeenCalledWith('natation');
    });

    it('notifie le retour à « Tous »', async () => {
        const onChange = vi.fn();
        render(<CategoryFilter value="fitness" onChange={onChange} />);

        await userEvent.setup().click(screen.getByRole('button', { name: 'Tous' }));

        expect(onChange).toHaveBeenCalledWith('');
    });
});