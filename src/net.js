// Liaison directe entre navigateurs (WebRTC, bibliothèque Trystero). Aucun compte, aucune clé.
// Les relais publics ne servent qu'à se trouver ; le match passe ensuite d'un navigateur à l'autre.
import { joinRoom } from 'trystero';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), v => ABC[v & 31]).join('');
export const cleanCode = s => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
export class Net {
  constructor(code, cb) {
    const q = new URLSearchParams(location.search), local = ['localhost', '127.0.0.1'].includes(location.hostname) && q.get('relais'); this.cb = cb; this.peers = new Set();
    const cfg = { appId: 'foot-cinq-contre-cinq-web-v1', identity: 'none' }; if (local) cfg.relayConfig = { urls: [local] };
    this.room = joinRoom(cfg, 'salon-' + code); this.ac = {};
    for (const n of ['hi', 'lob', 'act', 'in', 'st', 'ev', 'go', 'ctl']) { const a = this.ac[n] = this.room.makeAction(n); a.onMessage((d, c) => { try { cb.msg(n, d, c.peerId); } catch (e) { console.warn('message ignoré', n, e); } }); }
    this.room.onPeerJoin(({ peerId }) => { this.peers.add(peerId); cb.join(peerId); }); this.room.onPeerLeave(({ peerId }) => { this.peers.delete(peerId); cb.leave(peerId); }); this.room.onError(e => cb.error?.(e));
  }
  send(n, d, target) { if (target ? !this.peers.has(target) : !this.peers.size) return; try { this.ac[n].send(d, target ? { target } : undefined)?.catch?.(() => {}); } catch { } }
  ping(id) { return this.room.ping(id); }
  close() { try { this.room.leave(); } catch { } }
}
