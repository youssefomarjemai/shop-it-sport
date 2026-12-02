const FILES: Record<string, string> = {
    // ----- Football -----
    'chaussures de football a crampons': 'chaussures-football.glb',
    "maillot d'entrainement": 'maillot-entrainement.glb',
    'ballon de football taille 5': 'ballon-football.glb',

    // ----- Running -----
     'chaussures de running route': 'chaussures-running.glb',
     'montre gps de course': 'montre-gps.glb',

    // ----- Fitness -----
     'corde a sauter lestee': 'corde-sauter.glb',
     'halteres reglables 20 kg': 'halteres.glb',
     'tapis de yoga antiderapant': 'tapis-yoga.glb',

    // ----- Natation -----
     'lunettes de natation': 'lunettes-natation.glb',
     'maillot de bain de competition': 'maillot-bain.glb',

    // ----- Raquette -----
     'raquette de tennis adulte': 'raquette-tennis.glb',

    // ----- Accessoires -----
     'gourde isotherme 750 ml': 'gourde-isotherme.glb',
};

const normalize = (text: string) =>
    text
        .toLowerCase()
        .replace(/’/g, "'")
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();

export const productModel = (name: string): string | undefined => {
    const file = FILES[normalize(name)];
    return file ? `/models/${file}` : undefined;
};