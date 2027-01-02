# Images du footballeur Mixamo pour le jeu : peau unie en teinte, tissus en gris neutre (sans numéro ni logo), crâne sans cheveux peints.
# Usage : python3 corps-images.py <dossier des png> <corps.json> <sortie persos>
import sys, json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
D, J, O = sys.argv[1:]; N = 2048; m = json.load(open(J))['m']
alb = np.asarray(Image.open(D + '/tex0.png').convert('RGB').resize((N, N), Image.LANCZOS)).astype(float) / 255
nor = np.asarray(Image.open(D + '/tex3.png').convert('RGB').resize((N, N), Image.LANCZOS)).astype(float) / 255
def masque(n, f=None):
    U = np.array(m['Ch38_' + n]['u']).reshape(-1, 3, 2); P = np.array(m['Ch38_' + n]['p']).reshape(-1, 3, 3).mean(1); i = Image.new('L', (N, N)); d = ImageDraw.Draw(i)
    for u, p in zip(U, P):
        if f is None or f(p): d.polygon([(x * N, (1 - y) * N) for x, y in u], fill=255)
    return nd.binary_dilation(np.asarray(i) > 0, iterations=5)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
tete = masque('Body', lambda p: p[1] > 140 and abs(p[0]) < 12); main = masque('Body', lambda p: abs(p[0]) > 60); jambe = masque('Body', lambda p: p[1] < 70); tissu = masque('Shirt') | masque('Shorts') | masque('Socks'); pied = masque('Shoes')
L = lin(alb); lum = L @ [.3, .59, .11]; yy, xx = np.mgrid[:N, :N]
# Visage : teinte moyenne des joues
px = lambda x, y: (int(1024 + x * 2048 / 1500 / 2), int(y * 1330 / 974 / 2)); a, b = px(480, 500), px(620, 640); joue = L[a[1]:b[1], a[0]:b[0]].reshape(-1, 3).mean(0); a, b = px(640, 230), px(860, 300); front = L[a[1]:b[1], a[0]:b[0]].reshape(-1, 3).mean(0); print('joue', joue.round(3), 'front', front.round(3))
# Cheveux peints : fondus vers le noir, on rend la peau manquante
zone = np.zeros((N, N), bool); zone[:px(0, 905)[1], 1024:] = 1; n, k = nd.label((lum < .02) & zone); t = nd.sum(np.ones_like(n), n, range(1, k + 1)); noir = np.isin(n, 1 + np.flatnonzero(t > 20000)); pres = nd.binary_dilation(noir, iterations=34) & zone
al = np.clip(lum / (front @ [.3, .59, .11] * .8), 0, 1); al = nd.gaussian_filter(al, 3); g = nd.gaussian_filter(np.random.default_rng(1).normal(size=(N, N)), 1.2) * .05; manque = np.where(pres, 1 - al, 0); bouche = (xx > 1024 + 960) & (yy < 130); manque[bouche] = 0; L = L + manque[..., None] * front * (1 + g[..., None]) * .93
lm = L @ [.3, .59, .11]; som = main & (yy < .68 * N) & (lm < .62 * np.median(lm[main])); som = nd.gaussian_filter(nd.binary_dilation(som, iterations=4).astype(float), 2) * main; L = L * (1 - som[..., None]) + np.median(L[main], axis=0) * som[..., None]
for M in (main, jambe): L[M] *= joue * .97 / np.median(L[M], axis=0)
# Mains : même clarté et même teinte que l'avant-bras (sinon elles paraissent gantées).
H = [np.percentile(L[nd.binary_erosion(M, iterations=12)], 60, axis=0) for M in (main, jambe)]; print('main', H[0].round(3), 'jambe', H[1].round(3)); L[main] *= H[1] / H[0]; mm = main.astype(float); pm = np.maximum(nd.gaussian_filter(mm, 24), 1e-3); bas = np.dstack([nd.gaussian_filter(np.where(main, L[..., c], 0), 24) / pm for c in range(3)]); L[main] = (L * (H[1] / np.maximum(bas, 1e-3)) ** .75)[main]
# Visage : la photo d'origine reste telle quelle. Cédric la trouve plus naturelle que la version éclaircie.
# Tissus : sans encre (fermeture), en gris
v = alb.mean(2); f = nd.grey_closing(v, size=(61, 61)); dur = nd.binary_dilation((f - v > .05) | ~tissu, iterations=7); w = nd.gaussian_filter((~dur).astype(float), 22); f2 = nd.gaussian_filter(np.where(dur, 0, v), 22) / np.maximum(w, 1e-3); f2 = np.where(w > .02, f2, f); encre = nd.gaussian_filter((nd.binary_dilation(f - v > .05, iterations=6)).astype(float), 3); q = v * (1 - encre) + f2 * encre; q = np.clip(q / np.percentile(q[tissu], 97), 0, 1); q = np.clip(.55 + .45 * q, 0, 1); L[tissu & ~tete & ~main & ~jambe] = lin(q)[tissu & ~tete & ~main & ~jambe][:, None]
plat = nor * 0 + np.array([.5, .5, 1]); e = (encre * (tissu & ~pied))[..., None] * .85; nor = nor * (1 - e) + plat * e
I = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8'))
# Visage en pleine définition : grandes formes de l'image travaillée, grain de peau de l'image d'origine.
hv, hw = int(.33 * 4096), 2048; HD = lin(np.asarray(Image.open(D + '/tex0.png').convert('RGB')).astype(float)[:hv, 2048:] / 255); up = lambda A: np.dstack([np.asarray(Image.fromarray(A[:hv // 2, 1024:, c].astype('float32')).resize((hw, hv), Image.BICUBIC)) for c in range(3)]); garde = 1 - np.clip(np.asarray(Image.fromarray(manque[:hv // 2, 1024:].astype('float32')).resize((hw, hv), Image.BICUBIC)), 0, 1); V = up(L); fin = HD - up(lin(alb)); V = np.clip(V + fin * garde[..., None], 0, 1); I(srgb(V)).resize((2048, 1024), Image.LANCZOS).save(O + '/pro_visage_m.webp', quality=88, method=6)
I(srgb(L)).save(O + '/pro_peau_m.webp', quality=86, method=6); I(nor).save(O + '/pro_relief_m.webp', quality=82, method=6)
A = Image.open(D + '/tex0.png').convert('RGB'); c = (3300 + (433) / 1400 * 796, 1700 + (1483 - 990) / 880 * 500); r = 4096 * .5 / 7.7; A.crop([int(x) for x in (c[0] - r, c[1] - r, c[0] + r, c[1] + r)]).resize((256, 256), Image.LANCZOS).save(O + '/pro_oeil_m.webp', quality=88)
# Mèches : relief (rouge, vert), clarté (bleu), découpe (alpha)
h = np.asarray(Image.open(D + '/tex4.png').resize((896, 896), Image.LANCZOS)).astype(float) / 255; hn = np.asarray(Image.open(D + '/tex5.png').convert('RGB').resize((896, 896), Image.LANCZOS)).astype(float) / 255; cl = h[..., :3].mean(2); print('mèches', np.percentile(cl[h[..., 3] > .5], [5, 50, 95]), 'alpha moyen', h[..., 3].mean()); s = np.dstack([hn[..., 0], hn[..., 1], np.clip(cl / np.percentile(cl[h[..., 3] > .5], 97), 0, 1), h[..., 3]]); I(s).save(O + '/pro_cheveux_m.webp', quality=70, alpha_quality=60, method=6)
