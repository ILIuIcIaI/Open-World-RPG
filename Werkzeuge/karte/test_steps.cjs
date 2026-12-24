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
  // Gespraeche im Kampf (Kampfereignisse der Truppen): die Suche findet sie, der Endgegner zeigt sie unter „Im Kampf“
  for (const q of ['Nacht ist stärker', 'Für den Wald!']) {
    await ev(`document.querySelector('#search').value=${JSON.stringify(q)}; document.querySelector('#search').dispatchEvent(new Event('input'))`); await sleep(800);
    console.log(`Suche „${q}“:`, await ev(`[...document.querySelectorAll('#panel li[data-sel]')].map(li => li.querySelector('div > div').textContent + ' (' + li.querySelector('.sub').textContent.split(' · ')[0] + ')').join(' | ') || 'kein Treffer'`));
  }
  await shot('12-suche-kampf.png');
  console.log('Endgegner:', await ev(`(()=>{const li=document.querySelector('#panel li[data-sel]'); if(!li) return false; li.click(); return true;})()`)); await sleep(1500);
  console.log('Im Kampf:', await ev(`(()=>{const h=[...document.querySelectorAll('#panel h3')].find(x=>x.textContent==='Im Kampf'); if(!h) return 'Abschnitt fehlt';
    const ps=[]; for(let n=h.nextElementSibling; n && n.classList.contains('page'); n=n.nextElementSibling) ps.push(n.innerText.replace(/\\s+/g,' '));
    return ps.join(' || ');})()`));
  await shot('13-endgegner-kampf.png');
  console.log('Endgegner braucht:', await ev(`[...document.querySelectorAll('#panel dt')].find(d=>d.textContent==='Braucht')?.nextElementSibling.textContent || 'Angabe fehlt'`));
  // Zwischenszenen (Allgemeine Ereignisse): Der Treffer springt zum Ausloeser, die Szene ist offen, die gefundene Zeile umrandet und im Bild
  for (const [q, bild] of [['Kannst du auch nicht schlafen?', '14-nachtgespraech.png'], ['Drei. Du bist zäher', '15-wendepunkt.png'], ['stibitzt', '16-stehlen.png'], ['hilft die Weltkarte nicht', '17-weltkarte.png'], ['Vor ihm wartet ein Heilkristall', '18-ziel.png']]) {
    await ev(`document.querySelector('#search').value=${JSON.stringify(q)}; document.querySelector('#search').dispatchEvent(new Event('input'))`); await sleep(800);
    const treffer = await ev(`document.querySelector('#panel .where').textContent`);
    await clickSel('#panel li[data-sel*=\'"sz":\']'); await shot(bild);
    console.log(`Szene „${q}“: ${treffer}, erster bei`, await ev(`(()=>{const z=document.querySelector('#panel .ln.found'), wer=document.querySelector('#panel h2').textContent; if(!z) return wer+', Zeile FEHLT';
      const r=z.getBoundingClientRect(), a=document.querySelector('aside').getBoundingClientRect();
      return wer+', '+z.closest('details').querySelector('summary').textContent+', '+(z.closest('details').open && r.top>=a.top && r.bottom<=a.bottom ? 'Zeile im Bild: ' : 'Zeile NICHT im Bild: ')+z.innerText.replace(/\\s+/g,' ');})()`));
  }
  console.log('Gegenstand Weltkarte:', await clickSel('#panel a.ref[data-ref="i28"]'), await clickSel('#refpop details.szene > summary')); await shot('19-gegenstand-szene.png');
  console.log('Szenen-Tab:', await clickSel('[data-crumb]'), await clickSel('[data-tab="szenen"]'), await ev(`[...document.querySelectorAll('#panel .card > details.szene > summary')].map(e=>e.textContent).join(' | ')`)); await shot('20-zwischenszenen.png');
  // Ein Satz ueber einen Zeilenumbruch wird auch bei gewoehnlichen Ereignissen gefunden
  await ev(`document.querySelector('#search').value='den Frostdrachen noch schlafen sehen'; document.querySelector('#search').dispatchEvent(new Event('input'))`); await sleep(800);
  console.log('Satz über zwei Zeilen:', await ev(`document.querySelector('#panel li[data-sel]')?.textContent || 'kein Treffer'`));
  // Die Zeichenflaeche passt zur sichtbaren Groesse, auch wenn am Handy die Leiste das Fenster einklappt
  const flaeche = () => ev(`(()=>{const c=document.querySelector('#map'), r=c.getBoundingClientRect(); return (Math.abs(c.height-r.height*devicePixelRatio)<2 ? 'passt ' : 'VERZERRT ')+c.height+'/'+Math.round(r.height);})()`);
  console.log('Zeichenfläche:', await flaeche(), '| Leiste:', await clickSel('#sheetbar'), await flaeche()); await shot('21-karte-gross.png'); await clickSel('#sheetbar');
};
