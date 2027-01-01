// Liaison directe entre navigateurs (WebRTC, bibliothèque Trystero). Aucun compte, aucune clé.
// Les relais publics ne servent qu'à se trouver ; le match passe ensuite d'un navigateur à l'autre.
import { joinRoom, getRelaySockets } from 'trystero';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), v => ABC[v & 31]).join('');
export const cleanCode = s => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
// Accepte un code seul ou le lien d'invitation entier.
export const codeDe = s => { const m = /[?&]salon=([^&#\s]+)/i.exec(s || ''); return cleanCode(m ? m[1] : s); };
// Une seule liaison à la fois : avant d'en ouvrir une autre, on attend que la précédente soit vraiment fermée.
let fermeture = Promise.resolve(); export const libre = () => fermeture;
export class Net {
  constructor(code, cb) {
    const q = new URLSearchParams(location.search), local = ['localhost', '127.0.0.1'].includes(location.hostname) && q.get('relais'); this.cb = cb; this.peers = new Set(); this.fini = false;
    const cfg = { appId: 'foot-cinq-contre-cinq-web-v1', identity: 'none' }; if (local) cfg.relayConfig = { urls: [local] };
    this.room = joinRoom(cfg, 'salon-' + code); this.ac = {};
    for (const n of ['hi', 'lob', 'act', 'in', 'st', 'ev', 'go', 'ctl', 'non', 'bye']) { const a = this.ac[n] = this.room.makeAction(n); a.onMessage((d, c) => { if (this.fini) return; try { cb.msg(n, d, c.peerId); } catch (e) { console.warn('message ignoré', n, e); } }); }
    this.room.onPeerJoin(({ peerId }) => { if (this.fini) return; this.peers.add(peerId); cb.join(peerId); }); this.room.onPeerLeave(({ peerId }) => { this.peers.delete(peerId); if (!this.fini) cb.leave(peerId); }); this.room.onError(e => { if (!this.fini) cb.error?.(e); });
  }
  send(n, d, target) { if (target ? !this.peers.has(target) : !this.peers.size) return; try { return this.ac[n].send(d, target ? { target } : undefined)?.catch?.(() => {}); } catch { } }
  ping(id) { return this.room.ping(id); }
  // Serveurs de rencontre joignables : aucun d'ouvert veut dire que le réseau bloque la mise en relation.
  relais() { try { const s = Object.values(getRelaySockets()); return { ouverts: s.filter(w => w?.readyState === 1).length, total: s.length }; } catch { return { ouverts: 0, total: 0 }; } }
  // Prévient les autres, puis ferme. Peut être appelé plusieurs fois sans risque.
  close(adieu) { if (this.fini) return fermeture; const dit = adieu && this.peers.size ? this.send('bye', {}) : null; this.fini = true; const f = (async () => { if (dit) await Promise.race([dit, new Promise(r => setTimeout(r, 300))]); try { await Promise.race([this.room.leave(), new Promise(r => setTimeout(r, 2500))]); } catch { } })(); fermeture = Promise.all([fermeture, f]).then(() => { }); return fermeture; }
}
