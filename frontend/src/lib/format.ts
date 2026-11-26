const priceFormatter = new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
});

export const formatPrice = (value: number): string => priceFormatter.format(value);