// Baixa as fotos, logos de parceiros e a fonte Quenda do site atual do Farmun
// durante o build na Vercel e otimiza as fotos em WebP.
import { writeFile, mkdir } from 'node:fs/promises';

const BASE = 'https://institutofarmun.com';
let sharp = null;
try { sharp = (await import('sharp')).default; } catch { console.log('sharp indisponível, usando arquivos originais'); }

const photos = {
  'farmday-equipe': '/site/assets/img/galeria/0.png',
  'farmday-palestra': '/site/assets/img/galeria/1.png',
  'farmday-algodao': '/site/assets/img/galeria/2.png',
  'farmday-moldura': '/site/assets/img/galeria/3.png',
  'farmday-colheitadeira': '/site/assets/img/galeria/4.png',
  'farmday-fardo': '/site/assets/img/galeria/5.png',
  'farmday-aerea': '/site/assets/img/galeria/6.png',
  'farmun-fundadoras': '/storage/about/large/15965774685f29d6bcbdfc7.png',
};

// recortes que tiram as bordas onduladas/transparentes das fotos do site antigo
const crops = {
  'farmday-aerea': { left: 6, top: 32, width: 562, height: 422 },
  'farmday-colheitadeira': { left: 6, top: 98, width: 578, height: 402 },
  'farmday-equipe': { left: 6, top: 4, width: 938, height: 452 },
  'farmday-fardo': { left: 6, top: 92, width: 710, height: 374 },
  'farmday-moldura': { left: 6, top: 54, width: 938, height: 412 },
  'farmday-palestra': { left: 4, top: 4, width: 942, height: 406 },
  'farmun-fundadoras': { left: 196, top: 230, width: 720, height: 652 },
};

const partners = {
  'agrihub': '15923395675ee92c6f556af', 'agrobravo': '15923396915ee92ceb52281',
  'agroligadas': '15923397035ee92cf7c52e6', 'agrouniao': '15923397385ee92d1aba8a8',
  'andef': '15923397545ee92d2a23557', 'aprosoja': '15923397675ee92d37d2fd5',
  'bom-futuro': '15923397855ee92d491a461', 'direne-faria': '165788755162d15b3f96d33',
  'famato': '15923397985ee92d56732fe', 'friboi': '15923398125ee92d647535e',
  'fundacao-mt': '15923398325ee92d789a3ca', 'governo-mt': '15923398465ee92d8654919',
  'john-deere': '15923398865ee92dae07ce1', 'natter': '163838819261a7d1e088303',
  'netpixel': '15923399005ee92dbce609d', 'soul': '15923399135ee92dc931543',
};

async function get(path) {
  const r = await fetch(BASE + path);
  if (!r.ok) throw new Error(path + ' ' + r.status);
  return Buffer.from(await r.arrayBuffer());
}

await mkdir('img', { recursive: true });
await mkdir('logos', { recursive: true });
await mkdir('fonts', { recursive: true });

const jobs = [];
for (const [name, path] of Object.entries(photos)) {
  jobs.push((async () => {
    const buf = await get(path);
    if (sharp) await writeFile(`img/${name}.webp`, await (crops[name] ? sharp(buf).extract(crops[name]) : sharp(buf)).flatten({ background: '#FFF9EC' }).resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer());
    else await writeFile(`img/${name}.webp`, buf);
  })());
}
for (const [name, id] of Object.entries(partners)) {
  jobs.push((async () => {
    const buf = await get(`/storage/partner/small/${id}.png`);
    await writeFile(`logos/${name}.png`, buf);
  })());
}
jobs.push((async () => { await writeFile('fonts/quenda-medium.woff', await get('/site/assets/font/Quenda-Medium/Quenda-Medium.woff')); })());

const res = await Promise.allSettled(jobs);
const fails = res.filter(r => r.status === 'rejected');
fails.forEach(f => console.log('falhou:', f.reason?.message));
console.log(`assets prontos: ${res.length - fails.length}/${res.length}`);
