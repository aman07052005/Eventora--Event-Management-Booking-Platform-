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

const categoryMotifs = {
    Technology: '<rect x="82" y="60" width="184" height="184" rx="28"/><rect x="116" y="94" width="116" height="116" rx="12"/><path d="M145 150h26l18-25 25 50h-25l-16 25-22-50h-24"/><path d="M110 36v24m38-24v24m38-24v24m38-24v24m-114 184v24m38-24v24m38-24v24m38-24v24M58 96h24m-24 40h24m-24 40h24m-24 40h24m184-120h24m-24 40h24m-24 40h24m-24 40h24"/>',
    Music: '<circle cx="166" cy="150" r="94"/><circle cx="166" cy="150" r="62"/><circle cx="166" cy="150" r="12" fill="${LIGHT}"/><path d="M166 56v82m0 0a22 22 0 1 0 18 22V88l52-13v62m0 0a22 22 0 1 0 18 22V52z"/><path d="M58 265V211m36 54V180m36 85V225m36 40V196m36 69V165m36 100V211"/>',
    Business: '<path d="M62 244h210M82 222v-74h42v74m35 0V112h42v110m35 0V72h42v150"/><path d="m84 116 62-42 48 18 68-54m-27 1h27v27"/><circle cx="146" cy="74" r="9" fill="${LIGHT}"/><circle cx="194" cy="92" r="9" fill="${LIGHT}"/>',
    Art: '<path d="M163 54c-61 0-110 43-110 98 0 51 40 88 84 88h24c13 0 21-13 14-24-7-12 1-27 15-27h21c32 0 55-24 55-55 0-45-44-80-103-80z" fill="${LIGHT}" fill-opacity=".18"/><circle cx="108" cy="129" r="11" fill="${LIGHT}"/><circle cx="145" cy="94" r="11" fill="${LIGHT}"/><circle cx="191" cy="99" r="11" fill="${LIGHT}"/><circle cx="224" cy="133" r="11" fill="${LIGHT}"/><path d="m197 247 65-91 20 15-65 91-31 10z"/><path d="m255 164 20-28 22 16-20 28"/>',
    'Food & Drink': '<circle cx="156" cy="158" r="91"/><circle cx="156" cy="158" r="63"/><path d="M74 84V42m18 42V42m-9 0v62m0 0v140m153-199v199m0-199c-29 22-31 54-31 80h31"/><path d="M125 129c8-17 8-28 1-41m31 41c8-17 8-28 1-41m31 41c8-17 8-28 1-41"/>',
    Sports: '<circle cx="164" cy="152" r="98"/><path d="M90 88c36 22 50 50 42 84-7 28-25 48-56 61m139-157c-36 22-50 50-42 84 7 28 25 48 56 61M72 130c38 9 68 1 92-25 20-22 29-48 27-79m-27 252c2-31-7-57-27-79-24-26-54-34-92-25m184-44c-38 9-68 1-92-25"/><path d="M46 266h235M76 288h175" stroke-dasharray="14 16"/>',
    Wellness: '<circle cx="164" cy="98" r="36" fill="${LIGHT}" fill-opacity=".28"/><path d="M164 244c-9-52-7-93 0-125m0 125c-43-12-71-38-83-77 43-2 71 23 83 77zm0 0c43-12 71-38 83-77-43-2-71 23-83 77zm0-5c-54-3-89-22-106-57 44-13 81 6 106 57zm0 0c54-3 89-22 106-57-44-13-81 6-106 57zm-90 38h180"/>',
    Education: '<path d="M56 82c46-17 84-10 111 14v155c-27-24-65-31-111-14zm222 0c-46-17-84-10-111 14v155c27-24 65-31 111-14z"/><path d="M167 96v155m-78-128c25-7 45-4 62 8m-62 29c25-7 45-4 62 8m71-45c-25-7-45-4-62 8m62 29c-25-7-45-4-62 8"/><path d="m232 42 24 24-52 52-31 7 7-31z"/>',
    Community: '<circle cx="164" cy="92" r="34"/><circle cx="80" cy="118" r="27"/><circle cx="248" cy="118" r="27"/><path d="M95 245c0-55 28-88 69-88s69 33 69 88m-168-4c0-42 19-68 49-74m126 74c0-42-19-68-49-74"/><path d="M63 272h202"/>',
    Travel: '<path d="M165 264s-91-101-91-159a91 91 0 1 1 182 0c0 58-91 159-91 159z"/><circle cx="165" cy="105" r="34"/><path d="M55 273c37-31 65-29 93-7s54 24 96-12" stroke-dasharray="12 14"/><path d="m234 228 15 27-31 2"/>',
    'Gaming & Esports': '<path d="M83 115c9-34 30-51 59-51h44c29 0 50 17 59 51l31 99c9 28-18 47-40 28l-44-38h-56l-44 38c-22 19-49 0-40-28z"/><path d="M112 122v54m-27-27h54"/><circle cx="212" cy="132" r="8" fill="${LIGHT}"/><circle cx="238" cy="157" r="8" fill="${LIGHT}"/><path d="M166 95v15"/>',
    'Fashion & Design': '<path d="m164 55 42 30-42 35-42-35zM164 55v-20m-9 0h18m-93 85 84-35 84 35-28 35v106H99V155z"/><path d="M127 137v72m74-72v72m-88 10h102"/><circle cx="164" cy="150" r="6" fill="${LIGHT}"/>',
    'Science & Astronomy': '<circle cx="164" cy="154" r="28" fill="${LIGHT}" fill-opacity=".32"/><ellipse cx="164" cy="154" rx="108" ry="44" transform="rotate(-28 164 154)"/><ellipse cx="164" cy="154" rx="108" ry="44" transform="rotate(36 164 154)"/><circle cx="69" cy="207" r="14" fill="${LIGHT}"/><circle cx="243" cy="99" r="11" fill="${LIGHT}"/><circle cx="190" cy="257" r="8" fill="${LIGHT}"/><path d="M59 74h24m-12-12v24m187 130h30m-15-15v30"/>',
    'Environment & Sustainability': '<path d="M164 254c-4-49-7-106 18-164m-18 164c-42-10-69-36-80-77 42-1 68 24 80 77zm5-52c38-9 62-34 72-71-38 0-62 22-72 71zm-10-46c-34-8-56-29-65-62 34 0 56 19 65 62zm13 5c30-6 49-24 57-52-29 0-48 16-57 52z"/><path d="M81 278h167m-140-14 12 14-12 14m104-28 12 14-12 14"/>',
    'Literature & Poetry': '<path d="M55 78c46-17 84-10 111 14v155c-27-24-65-31-111-14zm222 0c-46-17-84-10-111 14v155c27-24 65-31 111-14z"/><path d="M167 92v155m-80-127c22-6 41-4 57 6m-57 31c22-6 41-4 57 6m82-43c-22-6-41-4-57 6m57 31c-22-6-41-4-57 6"/><path d="M95 52h30m-15-15v30m130-13h21m-10-10v21"/>',
    'Photography & Cinematography': '<rect x="51" y="89" width="226" height="157" rx="24"/><path d="m103 89 19-34h75l20 34"/><circle cx="163" cy="168" r="57"/><circle cx="163" cy="168" r="34"/><circle cx="251" cy="119" r="8" fill="${LIGHT}"/><path d="M83 224 117 190l29 29 24-23 45 48"/>',
    'Automobile & Mobility': '<path d="m65 190 25-64c6-15 20-24 37-24h72c18 0 31 8 40 24l28 64 20 15v39h-29m-184 0H54v-39z"/><path d="M91 169h170m-139-67-17 67m95-67 21 67"/><circle cx="101" cy="240" r="22"/><circle cx="245" cy="240" r="22"/><path d="M42 282h245" stroke-dasharray="22 18"/>',
    'Community & Social Impact': '<path d="M164 252S69 194 69 127c0-36 26-60 59-60 18 0 30 8 36 24 6-16 18-24 36-24 33 0 59 24 59 60 0 67-95 125-95 125z"/><path d="M48 177h52l23-34 34 67 26-42 20 28h78"/><circle cx="78" cy="110" r="9" fill="${LIGHT}"/><circle cx="250" cy="110" r="9" fill="${LIGHT}"/>',
    'Family & Recreation': '<path d="m164 52 80 78-80 78-80-78z"/><path d="m164 52 0 156m-80-78h160m-80 78-8 35m8-35 20 35m-20-35 43 47m-43-47-50 49"/><circle cx="78" cy="241" r="18"/><circle cx="252" cy="243" r="18"/><path d="M54 284c16-25 32-25 48 0m126 0c16-25 32-25 48 0"/>',
    'Comedy & Performing Arts': '<path d="M67 85c40-24 85-24 124 0v109c-39 24-84 24-124 0z"/><path d="M145 85c39-24 84-24 124 0v109c-40 24-85 24-124 0z"/><path d="M96 136h17m-17 21 17-9m90-12h17m-17 21 17-9"/><path d="M77 241c24 17 47 17 70 0m20 0c24 17 47 17 70 0"/>'
};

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
<g transform="translate(700 130)" fill="none" stroke="${light}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity=".9">${(categoryMotifs[event.category] || categoryMotifs.Technology).replaceAll('${LIGHT}', light)}</g>
<path d="M0 558 C 210 505, 430 670, 690 586 S 1030 522, 1200 586 V675 H0Z" fill="#081221" opacity=".32"/>
<rect x="84" y="76" width="52" height="5" rx="2.5" fill="${light}"/><text x="84" y="116" class="category">${escapeXml(event.category.toUpperCase())}</text>
<text x="1080" y="112" text-anchor="end" class="index">EVENTORA  /  ${String(index + 1).padStart(3, '0')}</text>
<text x="84" y="626" class="footer">FICTIONAL DEMONSTRATION EVENT</text>
<style>.category{font:700 16px Inter,Arial,sans-serif;letter-spacing:4px;fill:#fff}.index{font:600 14px Inter,Arial,sans-serif;letter-spacing:2px;fill:#fff;opacity:.72}.footer{font:700 12px Inter,Arial,sans-serif;letter-spacing:3px;fill:#fff;opacity:.68}</style></svg>`;
    fs.writeFileSync(path.join(destination, `${event.demoId}.svg`), svg);
});
console.log(`Generated ${allDemoEvents.length} local original SVG event covers.`);
