// Testschritte: Klicks ueber die echten Bedienelemente (data-Attribute), danach Bildschirmfotos.
module.exports = async ({ ev, shot, click, sleep }) => {
  const clickSel = async sel => { const ok = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return false; e.click(); return true;})()`); await sleep(1500); return ok; };
  console.log('Ort Lindenfeld:', await clickSel('[data-town="Lindenfeld"]')); await sleep(1500); await shot('02-lindenfeld.png');
  console.log('Haus Weber:', await clickSel('[data-open="37"]')); await shot('03-haus-weber.png');
  console.log('Hanna:', await clickSel('#panel [data-sel*=\'"map":37\']')); await shot('04-hanna.png');
  console.log('Dungeon-Tab:', await clickSel('[data-crumb]'), await clickSel('[data-tab="dungeons"]')); await shot('05-dungeons.png');
  console.log('Bienenhoehle:', await clickSel('[data-open="300"]')); await shot('06-bienenhoehle.png');
  const boss = await ev(`(()=>{const e=[...document.querySelectorAll('#panel [data-sel]')].find(x=>x.textContent.includes('Boss')); if(!e) return false; e.click(); return true;})()`); await sleep(1500);
  console.log('Boss:', boss); await shot('07-boss.png');
  console.log('Geheimnisse:', await clickSel('[data-crumb]'), await clickSel('[data-tab="geheim"]')); await shot('08-geheim.png');
  const st = await ev(`(()=>{const e=[...document.querySelectorAll('#panel li[data-sel]')].find(x=>x.querySelector('.ic').textContent==='📜'); e.click(); return e.textContent;})()`); await sleep(1500);
  console.log('Gedenkstein:', st); await shot('09-stein.png');
  await ev(`document.querySelector('#search').value='Königshonig'; document.querySelector('#search').dispatchEvent(new Event('input'))`); await sleep(800); await shot('10-suche.png');
  console.log('Suche:', await ev(`document.querySelector('#panel .where').textContent`));
  console.log('Item-Ref:', await clickSel('#panel a.ref[data-ref], #panel [data-sel]'));
  await ev(`(()=>{const a=document.querySelector('#panel a.ref[data-ref]'); if(a) a.click();})()`); await sleep(800); await shot('11-gegenstand.png');
};
