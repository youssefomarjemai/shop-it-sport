
const FILES: Record<string, string> = {
    'gourde isotherme 750 ml': 'gourde-isotherme.jpg',
    'raquette de tennis adulte': 'raquette-tennis.jpg',
    'maillot de bain de competition': 'maillot-bain.jpg',
    'lunettes de natation': 'lunettes-natation.jpg',
    'corde a sauter lestee': 'corde-sauter.jpg',
    'chaussures de running route': 'chaussures-running.jpg',
    'chaussures de football a crampons': 'chaussures-football.jpg',
    'montre gps de course': 'montre-gps.jpg',
    'halteres reglables 20 kg': 'halteres.jpg',
    'tapis de yoga antiderapant': 'tapis-yoga.jpg',
    'ballon de football taille 5': 'ballon-football.jpg',
    "maillot d'entrainement": 'maillot-entrainement.jpg',
};

const normalize = (text: string) =>
    text
        .toLowerCase()
        .replace(/’/g, "'")
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();

export const productImage = (name: string): string | undefined => {
    const file = FILES[normalize(name)];
    return file ? `/images/products/${file}` : undefined;
};
