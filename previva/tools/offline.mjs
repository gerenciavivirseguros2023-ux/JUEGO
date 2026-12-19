// Crea una copia sin red. No cambia el paquete de Firebase.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
let html = readFileSync('dist-single/index.html','utf8');
function data(path, mime) {
  return 'data:'+mime+';base64,'+readFileSync('public/'+path).toString('base64');
}
for (const dir of ['brand','models']) {
  for (const f of readdirSync('public/'+dir)) {
    if (!/\.(glb|png)$/.test(f)) continue;
    const path=dir+'/'+f;
    const value=data(path,f.endsWith('glb')?'model/gltf-binary':'image/png');
    html=html.replaceAll('./'+path,value).replaceAll(path,value);
  }
}
html=html.replaceAll('./favicon.svg',data('favicon.svg','image/svg+xml'));
const images={};
for (const f of readdirSync('public/textures')) {
  if(f.endsWith('.webp')) images['textures/'+f]=data('textures/'+f,'image/webp');
}
let count=0;
html=html.replace(/`textures\/\$\{\w+\}_\$\{\w+\}\.webp`/g, pattern => {
  count++;
  return '('+JSON.stringify(images)+')['+pattern+']';
});
if(count!==1) throw Error('Verificar rutas WebP en el HTML');
writeFileSync('dist-single/Previva-Prueba.html',html);
