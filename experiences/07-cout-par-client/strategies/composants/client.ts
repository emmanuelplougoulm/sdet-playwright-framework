// Ce qu'un client peut faire varier. Tout le reste est commun.
export type Etape = 'identite' | 'justificatif' | 'signature';

export interface Client {
  id: string;
  nom: string;
  etapes: Etape[];
  suivant?: string; // libellé du bouton pour passer à l'étape suivante, « Continuer » par défaut
  telephone?: boolean; // l'identité demande aussi un téléphone
  depot?: 'champ' | 'zone'; // le justificatif se dépose dans un champ fichier, ou par un bouton dans une zone
  signature?: 'case' | 'nom'; // on signe en cochant, ou en cochant et en retapant son nom
}
