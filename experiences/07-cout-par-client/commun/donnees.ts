// Données partagées par les deux stratégies : elles ne comptent dans aucune des deux mesures.
export interface Personne {
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  naissance: string; // servira au changement « nouveau champ obligatoire »
}

export const PERSONNE: Personne = {
  prenom: 'Camille',
  nom: 'Martin',
  email: 'camille.martin@example.com',
  telephone: '0600000000',
  naissance: '1990-04-12',
};

export const JUSTIFICATIF = { name: 'justificatif.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 justificatif fictif') };
