// node ma-hoa.mjs <du-lieu.json> <file-mat-khau>  ->  ghi rieng.js
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as c } from 'node:crypto';
const du = JSON.stringify(JSON.parse(readFileSync(process.argv[2], 'utf8'))), mk = readFileSync(process.argv[3], 'utf8').trim();
if (mk.length < 16) throw new Error('Mật khẩu phải từ 16 ký tự.');
const muoi = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12)), vong = 600000, ma = new TextEncoder();
const goc = await c.subtle.importKey('raw', ma.encode(mk), 'PBKDF2', false, ['deriveKey']);
const khoa = await c.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: muoi, iterations: vong }, goc, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const b = x => Buffer.from(x).toString('base64');
writeFileSync(new URL('rieng.js', import.meta.url), `const RIENG = ${JSON.stringify({ vong, muoi: b(muoi), iv: b(iv), du: b(await c.subtle.encrypt({ name: 'AES-GCM', iv }, khoa, ma.encode(du))) })};\n`);
