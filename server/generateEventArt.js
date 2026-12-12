const fs = require('node:fs');
const path = require('node:path');
const { allDemoEvents } = require('./demoData');

const palettes = [
    ['#121A45', '#6848D6', '#9A8CFF'], ['#32133F', '#D43F83', '#FFB86B'], ['#102F3C', '#168D91', '#9DE6CD'], ['#302044', '#955ED6', '#E2A5CE'],
    ['#3A2014', '#B46C37', '#F6CF91'], ['#10283C', '#1C7590', '#87D4D0'], ['#1D3442', '#5E8C83', '#D0D7A1'], ['#152F5C', '#5278CB', '#B2C9FF'],
    ['#143B3B', '#2D9B79', '#B8E27A'], ['#142C42', '#2F7F9B', '#9ADCE1'], ['#1C1747', '#5F40D8', '#B19AFF'], ['#411A35', '#C14C7E', '#FFB8A5'],
    ['#101E43', '#4169B6', '#A0D6F6'], ['#143D36', '#37856E', '#B8D88D'], ['#3D1D39', '#A43D75', '#F2B9CF'], ['#172B45', '#386A9B', '#A7D3DD'],
    ['#3B2B1D', '#95613D', '#D8AE72'], ['#193B40', '#3F958F', '#B9DBCB'], ['#463221', '#B77942', '#F4C983'], ['#37203F', '#8B4F98', '#EAA0B5']
];

const escapeXml = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character]);
const destination = path.join(__dirname, '..', 'client', 'public', 'images', 'events');
fs.mkdirSync(destination, { recursive: true });
allDemoEvents.forEach((event, index) => {
    const [deep, middle, light] = palettes[Math.floor(index / 5)];
    const motif = index % 5;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-labelledby="title description">
<title id="title">${escapeXml(event.title)}</title><desc id="description">Original abstract illustration for the fictional ${escapeXml(event.category)} demonstration event.</desc>
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${deep}"/><stop offset="1" stop-color="${middle}"/></linearGradient><radialGradient id="orb"><stop stop-color="${light}" stop-opacity=".92"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient><pattern id="grid" width="34" height="34" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#fff" opacity=".14"/></pattern></defs>
<rect width="1200" height="675" fill="url(#bg)"/><rect width="1200" height="675" fill="url(#grid)"/>
<circle cx="${790 + motif * 38}" cy="${110 + (index % 3) * 26}" r="${210 + motif * 12}" fill="url(#orb)" opacity=".78"/>
<path d="M${630 + motif * 16} -50 C ${1050 + motif * 9} 70, ${620 + motif * 14} 340, 1280 440" fill="none" stroke="${light}" stroke-opacity=".42" stroke-width="2"/>
<path d="M${680 + motif * 13} -50 C ${1110 + motif * 7} 115, ${720 + motif * 12} 350, 1280 490" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.5"/>
<path d="M0 558 C 210 505, 430 670, 690 586 S 1030 522, 1200 586 V675 H0Z" fill="#081221" opacity=".32"/>
<rect x="84" y="76" width="52" height="5" rx="2.5" fill="${light}"/><text x="84" y="116" class="category">${escapeXml(event.category.toUpperCase())}</text>
<text x="1080" y="112" text-anchor="end" class="index">EVENTORA  /  ${String(index + 1).padStart(3, '0')}</text>
<text x="84" y="626" class="footer">FICTIONAL DEMONSTRATION EVENT</text>
<style>.category{font:700 16px Inter,Arial,sans-serif;letter-spacing:4px;fill:#fff}.index{font:600 14px Inter,Arial,sans-serif;letter-spacing:2px;fill:#fff;opacity:.72}.footer{font:700 12px Inter,Arial,sans-serif;letter-spacing:3px;fill:#fff;opacity:.68}</style></svg>`;
    fs.writeFileSync(path.join(destination, `${event.demoId}.svg`), svg);
});
console.log(`Generated ${allDemoEvents.length} local original SVG event covers.`);
