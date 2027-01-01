// Sert le jeu construit sur cet ordinateur : node test/serve.mjs [port]   (8080 par défaut)
import { sert } from './nav.mjs'; const s = await sert('dist', +process.argv[2] || 8080); console.log('Jeu : ' + s.url + '   (Ctrl+C pour arrêter)');
