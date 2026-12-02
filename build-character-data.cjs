// Trích dữ liệu tĩnh từ bộ khung tham khảo, không ghi vào thư mục nguồn.
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const source = process.argv[2];
if (!source) throw new Error('Usage: node build-character-data.cjs <source-index.html>');
const text = fs.readFileSync(source, 'utf8');
function extract(begin, end, variable) {
  const start = text.indexOf(begin);
  const stop = text.indexOf(end, start);
  if (start < 0 || stop < 0) throw new Error(`Cannot find ${variable}`);
  const code = text.slice(start, stop).replace(`const ${variable} =`, `globalThis.${variable} =`);
  const context = {};
  vm.runInNewContext(code, context, {timeout: 3000});
  return context[variable];
}
const skins = extract('const SKINS = [', 'const CHARACTER_IMAGES', 'SKINS').map(({id,category,badge,name,desc,cost,img,attackImg,transformImg,evolutions}) => ({id,category,badge,name,desc,cost,img,attackImg,transformImg,evolutions:evolutions?.map(({name,img,cost,reqLevel,badge})=>({name,img,cost,reqLevel,badge}))||[]}));
const moves = extract('const CHARACTER_MOVES = {', 'function getCharacterMoves', 'CHARACTER_MOVES');
for (const skin of skins) {
  if (!moves[skin.id]) throw new Error(`Missing moves for ${skin.id}`);
  if (!fs.existsSync(path.join(__dirname, skin.img.replace(/^\.\//,'')))) throw new Error(`Missing image for ${skin.id}`);
}
fs.writeFileSync(path.join(__dirname,'characters-data.js'), 'window.GameCharacters = '+JSON.stringify({skins,moves})+';\n','utf8');
console.log(`Wrote ${skins.length} characters and ${Object.keys(moves).length} move sets`);
