// Gera public/og-padrao.png (1200x630). Rode com: node scripts/og.mjs
import sharp from 'sharp';
const amora = `<path d="M19.6 7.6c1.9-2.6 5.4-2.4 6.4-.6-1.6.4-2.8 1.5-3.4 3.1-1-.6-2-1.4-3-2.5Z" fill="#ffc94d"/>
<g fill="#a3245c"><circle cx="13" cy="11.5" r="3.6"/><circle cx="19.4" cy="12.6" r="3.4"/><circle cx="10.2" cy="17.4" r="3.7"/><circle cx="16.6" cy="17.6" r="3.9"/><circle cx="22.4" cy="18.4" r="3.3"/><circle cx="13.2" cy="23.4" r="3.6"/><circle cx="19.6" cy="23.6" r="3.4"/><circle cx="16.4" cy="27.6" r="2.8"/></g>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<rect width="1200" height="630" fill="#fffaf7"/>
<rect x="40" y="40" width="1120" height="550" rx="56" fill="#fbece6"/>
<g transform="translate(104 92) scale(2.3)">${amora}</g>
<text x="190" y="150" font-family="Segoe UI, Arial, sans-serif" font-size="46" font-weight="700" fill="#2b1e2a" letter-spacing="-1.5">amora bem querer</text>
<text x="110" y="320" font-family="Segoe UI, Arial, sans-serif" font-size="74" font-weight="700" fill="#2b1e2a" letter-spacing="-3">Compre com calma.</text>
<text x="110" y="410" font-family="Segoe UI, Arial, sans-serif" font-size="74" font-weight="700" fill="#2b1e2a" letter-spacing="-3">A gente já comparou.</text>
<rect x="110" y="480" width="230" height="56" rx="28" fill="#ffc94d"/>
<text x="225" y="517" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="24" font-weight="700" fill="#3a2600">Nossa escolha</text>
<text x="362" y="517" font-family="Segoe UI, Arial, sans-serif" font-size="26" fill="#6a5766">notas de 0 a 10, explicadas</text>
<path d="M930 590V300a90 90 0 0 1 180 0v290Z" fill="#a3245c"/>
</svg>`;
await sharp(Buffer.from(svg)).png().toFile('public/og-padrao.png');
console.log('public/og-padrao.png criado');
