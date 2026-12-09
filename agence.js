/* Informations de l'agence, communes à l'app (app/), à la carte en ligne (index.html) et à la page présentation.
   Une seule modification ici met à jour les 6 cartes. */
window.AGENCE = {
  site: 'www.mccann-afrique.com',              // site web de l'entreprise (sans https://)
  email: 'mccannconakry@mccannconakry.com',    // e-mail de contact de l'agence (pied de page)
  adresse: 'Kipé, Centre émetteur · Radisson Blu Hotel, Conakry',   // adresse de l'agence (pied de page de la carte et fiche contact)
  rue: 'Kipé, Centre émetteur · Radisson Blu Hotel',  // rue enregistrée dans la fiche contact (la ville et le pays viennent du profil)
  maps: 'https://www.google.com/maps/search/?api=1&query=Radisson+Blu+Hotel+Conakry',  // lien ouvert en touchant l'adresse (Google Maps)
  presentation: 'presentation.html',           // page « Présentation agence » (vidéo + présentation détaillée). Vide = onglet et bouton masqués.
  film: 'video/mccann-conakry-film-2026.mp4',  // présentation vidéo
  detail: 'presentation-detaillee/',          // présentation détaillée (page web interactive)
  // Hébergeur photo (Cloudinary, compte gratuit) : chaque collègue met sa photo en ligne depuis l'app.
  // cloud = « Cloud name » du compte, preset = nom du « upload preset » non signé. Vides = photos/prenom-nom.jpg déposées par l'administrateur.
  photos: { cloud: 'ztw05e17', preset: 'cartes_mccann' }
};
