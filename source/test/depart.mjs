// Hôte qui disparaît, salon introuvable, réseau bloqué, salon complet : chaque échec donne sa raison. node test/depart.mjs
process.argv = [process.argv[0], process.argv[1], 'rates', 'complet']; await import('./multi.mjs');
