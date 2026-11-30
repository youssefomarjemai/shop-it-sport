import type { Category } from '../types';

export type Theme = 'default' | Category;

export interface ThemeInfo {
    title: string;
    tagline: string;
}

export const THEMES: Record<Theme, ThemeInfo> = {
    default: {
        title: 'Catalogue',
        tagline: 'Tout l’équipement pour vous dépasser, du terrain à la piscine.',
    },
    football: {
        title: 'Football',
        tagline: 'Ballons, crampons et maillots : prêts pour le coup d’envoi.',
    },
    running: {
        title: 'Running',
        tagline: 'Chaussures et montres pour repousser vos limites.',
    },
    fitness: {
        title: 'Fitness',
        tagline: 'Haltères, tapis et cordes pour se muscler à la maison.',
    },
    natation: {
        title: 'Natation',
        tagline: 'Lunettes et maillots : glissez sans résistance.',
    },
    raquette: {
        title: 'Raquette',
        tagline: 'Tennis et sports de raquette : frappez juste.',
    },
    accessoires: {
        title: 'Accessoires',
        tagline: 'Gourdes et petits indispensables pour tous les sports.',
    },
};

export const THEME_KEYS = Object.keys(THEMES) as Theme[];