// node outils/vues.mjs <page de dist> <préfixe> <vue>...  : ouvre une planche dans Chrome et photographie chaque vue demandée.
import { sert, lance, page } from '../test/nav.mjs';
const [fic, pre, ...L] = process.argv.slice(2), s = await sert('dist'), b = await lance(), p = await page(b, { w: 1600, h: 1000 }); p.on('console', m => m.type() === 'log' && console.log('  ' + m.text())); await p.goto(s.url + fic); await p.waitForFunction(() => window.__pret, null, { timeout: 20000 });
for (const [i, v] of L.entries()) { const t = performance.now(); await p.evaluate(v => window.__vue(v), v); await p.screenshot({ path: `captures/${pre}_${i}.png` }); console.log(pre + '_' + i, v.slice(0, 80), Math.round(performance.now() - t) + ' ms'); }
console.log('erreurs', p.erreurs.length, p.erreurs.slice(0, 5)); await b.close(); s.ferme();
