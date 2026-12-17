import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {productCSVHeaders,productCSVText,parseProductCSV,validateProductCSV,csvPriceInKurus} from '../src/product-csv.mjs';
const header=productCSVHeaders.join(';');
const example=(extra={})=>({line:2,values:{urun_kodu:'test-sticker',urun_adi:'Sticker',kategori:'Sticker',urun_turu:'general',fiyat_tl:'350,50',stok:'4',yayinda:'0',aciklama:'',gorseller:'https://example.test/cover.jpg|https://example.test/detail.jpg',...extra}});
test('CSV parser handles UTF-8 BOM, quoted delimiters, multiline text and escaped quotes',()=>{
 const source='\uFEFF'+header+'\r\ntest;"Anı; defteri";Defter;book;"350,50";4;0;"İlk satır\nİkinci ""alıntı""";cover.jpg\r\n\r\n';
 const rows=parseProductCSV(source);assert.equal(rows.length,1);assert.equal(rows[0].line,2);assert.equal(rows[0].values.urun_adi,'Anı; defteri');assert.equal(rows[0].values.aciklama,'İlk satır\nİkinci "alıntı"');
});
test('CSV supports comma/tab separators, reordered columns and rejects malformed or excessive rows',()=>{
 for(const delimiter of [',','\t']){const fields=productCSVHeaders.slice().reverse();const row=example().values;const source=[fields,...[fields.map(k=>row[k])]].map(r=>r.map(v=>'"'+v.replaceAll('"','""')+'"').join(delimiter)).join('\n');assert.equal(parseProductCSV(source)[0].values.fiyat_tl,'350,50');}
 for(const source of ['',header,header+'\nmissing;fields',header+'\n"unclosed',header+'\n"title"oops;rest','wrong;header\nx;y'])assert.throws(()=>parseProductCSV(source));
 assert.throws(()=>parseProductCSV(header+'\n'+Array.from({length:201},()=>Object.values(example().values).join(';')).join('\n')),/200/);
});
test('CSV prices preserve integer kuruş and reject malformed grouping, signs and excessive precision',()=>{
 for(const [v,want]of [['350,50',35050],['350.50',35050],['1.250,50',125050],['1.250',125000],['0,01',1]])assert.equal(csvPriceInKurus(v),want);
 for(const v of ['1.2,50','3,5,0','2.5555','-5','1e3','0','Infinity'])assert.throws(()=>csvPriceInKurus(v));
});
test('CSV validates image order, explicit publication, quantities and duplicate product codes',()=>{
 let [r]=validateProductCSV([example()]);assert.deepEqual(r.errors,[]);assert.equal(r.product.active,false);assert.equal(r.product.price,35050);assert.equal(r.imageRefs[0],'https://example.test/cover.jpg');
 for(const extra of [{yayinda:''},{stok:'2.5'},{stok:'100001'},{urun_turu:'unknown'},{urun_kodu:'A B'},{gorseller:'http://example.test/a.jpg'},{gorseller:'https://user:secret@example.test/a.jpg'},{gorseller:Array.from({length:13},(_,i)=>i+'.jpg').join('|')}])assert.ok(validateProductCSV([example(extra)])[0].errors.length);
 assert.match(validateProductCSV([example()],{existingCodes:['test-sticker']})[0].errors.join(' '),/zaten kayıtlı/);
 assert.ok(validateProductCSV([example(),{...example(),line:3}]).every(r=>r.errors.some(e=>e.includes('birden fazla'))));
});
test('CSV local image files must be unambiguous, present, supported and within size limits',()=>{
 const row=example({gorseller:'KAPAK.jpg|detay.png'}),files=[{name:'kapak.JPG',size:24,type:'image/jpeg'},{name:'detay.png',size:24,type:'image/png'}];
 assert.deepEqual(validateProductCSV([row],{imageFiles:files})[0].errors,[]);
 assert.match(validateProductCSV([row])[0].errors.join(' '),/Fotoğrafı seçin/);
 assert.match(validateProductCSV([row],{imageFiles:[...files,{...files[0],name:'KAPAK.jpg'}]})[0].errors.join(' '),/Aynı adlı/);
 assert.match(validateProductCSV([row],{imageFiles:[{...files[0],size:9*1024*1024},files[1]]})[0].errors.join(' '),/8 MB/);
 assert.ok(validateProductCSV([example({gorseller:'folder/kapak.jpg'})],{imageFiles:files})[0].errors.length);
});
test('downloadable templates match the parser and default examples to inactive products',()=>{
 const template=fs.readFileSync('templates/urun-yukleme-sablonu.csv','utf8'),examples=fs.readFileSync('templates/urun-yukleme-ornek.csv','utf8');assert.equal(template,productCSVText());assert.equal(examples,productCSVText(true));
 const rows=parseProductCSV(examples);assert.equal(rows.length,2);assert.ok(rows.every(r=>r.values.yayinda==='0'));
 const imageFiles=rows.flatMap(r=>r.values.gorseller.split('|')).map(name=>({name,size:24,type:name.endsWith('.png')?'image/png':'image/jpeg'}));assert.ok(validateProductCSV(rows,{imageFiles}).every(r=>!r.errors.length));
 assert.equal(fs.readFileSync('dist-admin/assets/product-import-template.csv','utf8'),template);
 assert.equal(fs.existsSync('dist/assets/product-import-template.csv'),false);
});
