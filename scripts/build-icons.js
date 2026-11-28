const fs = require('fs');
const path = require('path');
const { icons } = require('@iconify-json/lucide/icons.json');

const iconNames = [
  'arrow-left-right',
  'arrow-up-from-line',
  'bell',
  'bot',
  'building',
  'chart-no-axes-column-increasing',
  'check',
  'chevron-left',
  'chevron-right',
  'circle-check',
  'circle-exclamation-point',
  'circle-minus',
  'circle-user-round',
  'clock',
  'cross',
  'download',
  'eye',
  'file-text',
  'image',
  'layers',
  'layout-dashboard',
  'log-out',
  'map',
  'map-pin',
  'menu',
  'message-circle',
  'package',
  'package-plus',
  'package-search',
  'pencil',
  'plus',
  'ruler',
  'search',
  'send',
  'sliders-horizontal',
  'trash',
  'triangle-exclamation-point',
  'truck',
  'users',
  'warehouse',
  'x'
];

const selectedIcons = {};
for (const name of iconNames) {
  if (!icons[name]) throw new Error(`Lucide icon not found: ${name}`);
  selectedIcons[name] = icons[name];
}

const output = `const iconSet = ${JSON.stringify({
  prefix: 'lucide',
  icons: selectedIcons,
  width: 24,
  height: 24
})};

const iconifyElement = customElements.get('iconify-icon');
if (!iconifyElement) throw new Error('Iconify web component must load before the Lucide icon set.');
iconifyElement.addCollection(iconSet);
`;

const outputPath = path.join(__dirname, '..', 'public', 'js', 'lucide-icons.js');
fs.writeFileSync(outputPath, output);

const componentPath = path.join(__dirname, '..', 'node_modules', 'iconify-icon', 'dist', 'iconify-icon.min.js');
const publicComponentPath = path.join(__dirname, '..', 'public', 'vendor', 'iconify', 'iconify-icon.min.js');
fs.mkdirSync(path.dirname(publicComponentPath), { recursive: true });
fs.copyFileSync(componentPath, publicComponentPath);
