
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import CategoryFilter from './CategoryFilter';

const categories = [
    { value: 'football', label: 'football' },
    { value: 'running', label: 'running' },
    { value: 'fitness', label: 'fitness' },
    { value: 'natation', label: 'natation' },
    { value: 'tennis', label: 'tennis' },
    { value: 'accessoires', label: 'accessoires' },
    { value: 'basketball', label: 'Basketball' },
];

describe('CategoryFilter', () => {
    it('affiche « Tous » et chaque catégorie', () => {
        render(
            <CategoryFilter
                value=""
                onChange={vi.fn()}
                categories={categories}
            />
        );

        expect(screen.getAllByRole('button')).toHaveLength(categories.length + 1);
        expect(screen.getByRole('button', { name: 'Tous' })).toBeInTheDocument();
    });

    it('marque la catégorie active', () => {
        render(
            <CategoryFilter
                value="running"
                onChange={vi.fn()}
                categories={categories}
            />
        );

        expect(screen.getByRole('button', { name: 'running' }))
            .toHaveAttribute('aria-pressed', 'true');

        expect(screen.getByRole('button', { name: 'Tous' }))
            .toHaveAttribute('aria-pressed', 'false');
    });

    it('marque « Tous » quand aucun filtre n’est actif', () => {
        render(
            <CategoryFilter
                value=""
                onChange={vi.fn()}
                categories={categories}
            />
        );

        expect(screen.getByRole('button', { name: 'Tous' }))
            .toHaveAttribute('aria-pressed', 'true');
    });

    it('notifie la catégorie choisie', async () => {
        const onChange = vi.fn();

        render(
            <CategoryFilter
                value=""
                onChange={onChange}
                categories={categories}
            />
        );

        await userEvent.setup().click(
            screen.getByRole('button', { name: 'natation' })
        );

        expect(onChange).toHaveBeenCalledWith('natation');
    });

    it('notifie le retour à « Tous »', async () => {
        const onChange = vi.fn();

        render(
            <CategoryFilter
                value="fitness"
                onChange={onChange}
                categories={categories}
            />
        );

        await userEvent.setup().click(
            screen.getByRole('button', { name: 'Tous' })
        );

        expect(onChange).toHaveBeenCalledWith('');
    });
});
