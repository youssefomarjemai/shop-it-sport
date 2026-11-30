import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Pagination from './Pagination';

describe('Pagination', () => {
    it('n’affiche rien quand il n’y a qu’une page', () => {
        const { container } = render(<Pagination page={1} totalPages={1} onChange={vi.fn()} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('affiche la page courante', () => {
        render(<Pagination page={2} totalPages={3} onChange={vi.fn()} />);
        expect(screen.getByText('Page 2 sur 3')).toBeInTheDocument();
    });

    it('désactive « Précédent » sur la première page', () => {
        render(<Pagination page={1} totalPages={3} onChange={vi.fn()} />);
        expect(screen.getByRole('button', { name: 'Précédent' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Suivant' })).toBeEnabled();
    });

    it('désactive « Suivant » sur la dernière page', () => {
        render(<Pagination page={3} totalPages={3} onChange={vi.fn()} />);
        expect(screen.getByRole('button', { name: 'Suivant' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Précédent' })).toBeEnabled();
    });

    it('passe à la page suivante', async () => {
        const onChange = vi.fn();
        render(<Pagination page={2} totalPages={3} onChange={onChange} />);

        await userEvent.setup().click(screen.getByRole('button', { name: 'Suivant' }));

        expect(onChange).toHaveBeenCalledWith(3);
    });

    it('revient à la page précédente', async () => {
        const onChange = vi.fn();
        render(<Pagination page={2} totalPages={3} onChange={onChange} />);

        await userEvent.setup().click(screen.getByRole('button', { name: 'Précédent' }));

        expect(onChange).toHaveBeenCalledWith(1);
    });
});