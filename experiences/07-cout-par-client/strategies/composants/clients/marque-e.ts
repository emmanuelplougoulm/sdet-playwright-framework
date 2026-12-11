import type { Client } from '../client';

export const marqueE: Client = {
  id: 'marque-e',
  nom: 'Marque E',
  etapes: ['identite', 'justificatif', 'signature'],
  suivant: 'Valider',
  telephone: true,
};
