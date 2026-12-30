import { test, expect, type Locator } from '@playwright/test';
import { citation } from '../src/data/paper';

const moving=async(movie:Locator)=>{
  await expect.poll(()=>movie.evaluate((v:HTMLVideoElement)=>!v.paused&&v.readyState>=2&&v.currentTime>.05)).toBe(true);
};
test.beforeEach(async({page})=>{
  page.on('pageerror',err=>{throw err});
  await page.goto('/');
  await page.addStyleTag({content:'html{scroll-behavior:auto!important}'});
});
test('the demo autoplays, loops, pauses and resumes on demand',async({page})=>{
  const v=page.locator('.teaser video');
  await moving(v);
  expect(await v.evaluate((e:HTMLVideoElement)=>[e.muted,e.hasAttribute('playsinline'),e.loop,e.videoWidth,e.videoHeight])).toEqual([true,true,true,1492,450]);
  expect(await page.locator('.gallery video[src]').count()).toBe(0);
  await page.locator('.teaser button').click();
  await expect(v).toHaveJSProperty('paused',true);
  await page.keyboard.press('Space');
  await moving(v);
  await v.evaluate((e:HTMLVideoElement)=>{e.currentTime=e.duration-.4});
  await expect.poll(()=>v.evaluate((e:HTMLVideoElement)=>e.currentTime)).toBeLessThan(4);
  // Check the caption after several frames of the next loop, past the seek event.
  await expect.poll(()=>v.evaluate((e:HTMLVideoElement)=>e.currentTime)).toBeGreaterThan(.5);
  await expect(page.locator('.teaser-scenes [aria-current]')).toHaveText('nuScenes 0038');
  await page.locator('nav a[href="#videos"]').click();
  await expect(v).toHaveJSProperty('paused',true);
  const gallery=page.locator('.gallery video');
  await expect(gallery).toHaveCount(4);
  await expect(page.locator('.gallery .camera-labels span:nth-child(2)')).toHaveText(Array(4).fill('Front + field'));
  await expect(page.locator('.gallery .camera-labels span:last-child')).toHaveText(Array(4).fill('BEV + field'));
  await expect(page.locator('.drive em')).toHaveText(['Extreme','Extreme','Hard','Hard']);
  const clips=await gallery.all();
  for(const [i,clip] of clips.entries()){
    await clip.scrollIntoViewIfNeeded();
    await moving(clip);
    expect(await clip.evaluate((e:HTMLVideoElement)=>[e.muted,e.hasAttribute('playsinline'),e.loop,e.videoWidth,e.videoHeight,Math.round(e.duration*4)])).toEqual([true,true,true,1828,252,[28,44,48,48][i]]);
  }
  await page.setViewportSize({width:390,height:860});
  for(const clip of clips){
    await clip.scrollIntoViewIfNeeded();
    await moving(clip);
    await expect(clip).toHaveJSProperty('videoWidth',908);
    await expect(clip).toHaveJSProperty('videoHeight',516);
  }
});
test('the teaser caption follows all three scenes in both layouts',async({page})=>{
  const movie=page.locator('.teaser video');
  const labels=page.locator('.teaser-scenes li');
  const scene=page.locator('.teaser-scenes [aria-current="step"]');
  await expect(labels).toHaveText(['nuScenes 0038','PandaSet 032','nuScenes 0930']);
  for(const width of [1360,390]){
    await page.setViewportSize({width,height:920});
    await expect(movie).toHaveJSProperty('videoWidth',width===390?800:1492);
    await moving(movie);
    await page.locator('.teaser button').click();
    await expect(movie).toHaveJSProperty('paused',true);
    expect(await movie.evaluate((v:HTMLVideoElement)=>Math.round(v.duration*4))).toBe(80);
    for(const [time,name] of [[6.75,'nuScenes 0038'],[7,'PandaSet 032'],[12.75,'PandaSet 032'],[13,'nuScenes 0930'],[0,'nuScenes 0038']] as const){
      await movie.evaluate((v:HTMLVideoElement,t)=>{v.currentTime=t},time);
      await expect(movie).toHaveJSProperty('seeking',false);
      await expect(scene).toHaveText(name);
    }
    await page.locator('.teaser button').click();
  }
});

test('resources, method, paired maps, results and citation',async({page})=>{
  await expect(page.locator('h1')).toHaveText('EnergyWAM');
  await expect(page.locator('h1')).toHaveAccessibleName('EnergyWAM');
  await expect(page.locator('h1 .lettering svg')).toHaveAttribute('aria-hidden','true');
  await expect(page.locator('nav .code')).toHaveAttribute('href',/^https:\/\/github\.com\//);
  await expect(page.locator('nav')).toContainText('arXiv');
  await expect(page.locator('.metrics strong')).toHaveText(['92.1','0.4664']);
  await page.locator('.framework').click();
  await expect(page.locator('dialog')).toBeVisible();
  await expect.poll(()=>page.locator('dialog img').evaluate((e:HTMLImageElement)=>e.naturalWidth)).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).not.toBeVisible();
  await page.locator('#navsim input').scrollIntoViewIfNeeded();
  await expect(page.locator('#navsim')).toHaveAttribute('data-frame',/[0-8]/);
  await page.locator('nav a[href="#bibtex"]').click();
  await expect(page.locator('#bibtex')).toBeInViewport();
  expect(await page.locator('pre code').textContent()).toBe(citation);
  await page.locator('#copy').click();
  await expect(page.locator('#copy')).toHaveText(/Copied|Selected/);
});
test('layout adapts to small screens and reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:390,height:850});
  await page.reload();
  const demo=page.locator('.teaser video');
  await expect(demo).toHaveJSProperty('paused',true);
  await expect(demo).toHaveAttribute('poster',/portrait.webp/);
  await expect(demo).not.toHaveAttribute('src',/./);
  await page.locator('.teaser button').click();
  await moving(demo);
  await expect(demo).toHaveJSProperty('videoHeight',990);
  const initial=await demo.evaluate((e:HTMLVideoElement)=>e.currentTime);
  await expect.poll(()=>demo.evaluate((e:HTMLVideoElement)=>e.currentTime)).toBeGreaterThan(initial+.3);
  await expect(page.locator('.teaser .tag')).toHaveText(['Front camera','BEV + field','Lane','Obstacle']);
  for(const width of [320,360,390,475,500,680,700,701,768,920,1024,1280,1440]){
    await page.setViewportSize({width,height:880});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth),String(width)).toBeLessThanOrEqual(width);
    const tags=await page.locator('.teaser').evaluate(e=>{
      const parent=e.getBoundingClientRect();
      const mobile=window.innerWidth<=700;
      const scale=parent.width/(mobile?800:1492);
      const origins=mobile?[[0,0],[0,458],[540,458],[540,728]]:[[0,0],[808,0],[1266,0],[1266,229]];
      const tags=[...e.querySelectorAll('.tag')].map(tag=>tag.getBoundingClientRect());
      const inset=tags[0].left-parent.left;
      return tags.every((tag,i)=>{
        const [x,y]=origins[i];
        return Math.abs(tag.left-parent.left-x*scale-inset)<1 &&
          Math.abs(tag.top-parent.top-y*scale-inset)<1 && tag.right<=parent.right+.5;
      });
    });
    expect(tags,'labels at '+width).toBe(true);
  }
  await expect(demo).toHaveJSProperty('videoHeight',450);
  await moving(demo);
});

test('NAVSIM plays all three examples on one clock, supports seeking and reduced motion',async({page})=>{
  const root=page.locator('#navsim');
  const range=root.locator('input');
  const toggle=root.locator('button');
  await range.scrollIntoViewIfNeeded();
  await expect(toggle).toHaveAccessibleName('Pause NAVSIM forecasts');
  await expect(root).toHaveAttribute('data-frame',/[1-8]/);
  await toggle.click();
  await range.focus();
  await page.keyboard.press('End');
  await expect(root).toHaveAttribute('data-frame','8');
  await expect(root.locator('.time')).toHaveText('4.0 s');
  await expect(root.locator('canvas')).toHaveCount(6);
  const pixels=()=>root.locator('canvas').evaluateAll(cs=>cs.map(c=>(c as HTMLCanvasElement).toDataURL().length));
  const end=await pixels();
  await expect(root.locator('.trace')).toHaveText('Plan');
  // Each BEV and potential panel still has a trajectory on the final frame.
  const paths = await root.locator('figure canvas:nth-child(2)').evaluateAll(canvases=>
    canvases.map(el=>[0,444,888].map(x=>{
      const data=(el as HTMLCanvasElement).getContext('2d')!.getImageData(x,0,432,270).data;
      let gold=0;
      for(let i=0;i<data.length;i+=4){
        if(data[i]>200 && data[i+1]>130 && data[i+1]<220 && data[i+2]<100) gold++;
      }
      return gold;
    }))
  );
  expect(paths.flat().every(n=>n>80)).toBe(true);
  await toggle.click();
  await expect(root).toHaveAttribute('data-frame','0');
  await toggle.click();
  await range.focus();
  await page.keyboard.press('Home');
  await expect(root).toHaveAttribute('data-frame','0');
  const start=await pixels();
  expect(start.every((v,i)=>v>5000 && v!==end[i])).toBe(true);
  await toggle.click();
  await expect(root).toHaveAttribute('data-frame',/[1-8]/);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(toggle).toHaveAccessibleName('Play NAVSIM forecasts');
  await page.setViewportSize({width:390,height:850});
  await expect(root.locator('figcaption').first()).toBeVisible();
  await expect(root.locator('[role=status]')).toBeHidden();
});

test('scores disclose the paper tables, switch, and collapse using the keyboard',async({page})=>{
  const nav=page.locator('[aria-controls="table-nav"]');
  const hug=page.locator('[aria-controls="table-hug"]');
  const table1=page.locator('#table-nav');
  const table2=page.locator('#table-hug');
  await expect(table1).toBeVisible();
  await expect(table2).toBeHidden();
  await expect(nav).toHaveAttribute('aria-expanded','true');
  await expect(hug).toHaveAttribute('aria-expanded','false');
  await nav.locator('strong').click();
  await expect(table1).toBeHidden();
  await nav.locator('strong').click();
  await expect(table1).toBeVisible();
  await expect(table1.locator('tr:not(.category) th[scope=row]')).toHaveCount(17);
  await expect(table1.locator('.category')).toHaveCount(3);
  await expect(table1.locator('.ours td:last-child b')).toHaveText('92.1');
  await hug.locator('strong').click();
  await expect(table1).toBeHidden();
  await expect(nav).toHaveAttribute('aria-expanded','false');
  await expect(table2).toBeVisible();
  await expect(table2.locator('th[scope=row]')).toHaveCount(11);
  await expect(table2.locator('th[scope=colgroup]')).toHaveText(['All 436 Scenarios','HD by Difficulty']);
  await expect(table2.locator('.ours td:nth-child(8) b')).toHaveText('0.4664');
  await expect(table2.locator('.ours td:last-child')).toHaveText('0.1392');
  await hug.click();
  await expect(table2).toBeHidden();
  await page.setViewportSize({width:390,height:860});
  for(const [button,panel] of [[nav,table1],[hug,table2]]){
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(panel).toBeVisible();
    const region=panel.locator('.table-scroll');
    const method=panel.locator('tbody th[scope=row]').first();
    const left=await method.evaluate(el=>el.getBoundingClientRect().left);
    await region.evaluate(el=>{el.scrollLeft=el.scrollWidth});
    await expect.poll(()=>region.evaluate(el=>el.scrollLeft)).toBeGreaterThan(20);
    expect(Math.abs(await method.evaluate(el=>el.getBoundingClientRect().left)-left)).toBeLessThan(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
    await region.focus();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(button).toBeFocused();
  }
});

test('NAVSIM and Results are peer sections with matching headings',async({page})=>{
  const results=page.locator('main > #results > h2');
  const navsim=page.locator('main > #results + section#navsim > h2');
  await expect(navsim).toHaveText('Planning Potentials on NAVSIM');
  await expect(page.locator('#method .overview')).toHaveText(/^EnergyWAM builds on /);
  for(const width of [1360,778,390]){
    await page.setViewportSize({width,height:889});
    await expect(navsim).toHaveCSS('font-size',await results.evaluate(el=>getComputedStyle(el).fontSize));
  }
});

test('body text and all three driving legends use the same presentation',async({page})=>{
  for(const selector of ['#abstract p','#method .overview']){
    await expect(page.locator(selector)).toHaveCSS('text-align','justify');
  }
  await expect(page.locator('.key')).toHaveCount(3);
  for(const legend of await page.locator('.key').all()){
    await expect(legend.locator('.marks span')).toHaveText(['Ego','Plan','Other vehicles']);
    await expect(legend).not.toContainText(/\d\s*s\b/);
    const shape=await legend.evaluate(el=>{
      const ego=getComputedStyle(el.querySelector('.ego')!,'::before');
      const dot=getComputedStyle(el.querySelector('.trace')!,'::after');
      return parseFloat(ego.height)>parseFloat(ego.width) && dot.width===dot.height && dot.borderRadius==='50%';
    });
    expect(shape).toBe(true);
  }
});

test('the wordmark stays on one line and the header respects motion preferences',async({page})=>{
  await page.evaluate(()=>document.fonts.ready);
  const field=page.locator('.field');
  const ribbon=field.locator('g').first();
  await expect(ribbon).toHaveCSS('animation-play-state','running');
  await expect(ribbon).not.toHaveCSS('animation-name','none');
  await page.locator('#results').scrollIntoViewIfNeeded();
  await expect(ribbon).toHaveCSS('animation-play-state','paused');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('h1').scrollIntoViewIfNeeded();
  await expect(field).not.toHaveAttribute('data-paused','');
  await expect(ribbon).toHaveCSS('animation-name','none');
  await expect(field.locator('.pulse').first()).toHaveCSS('animation-name','none');
  for(const width of [320,390,733,1360]){
    await page.setViewportSize({width,height:900});
    const fits=await page.locator('h1 .wordmark').evaluate(el=>{
      const r=el.getBoundingClientRect();
      const box=el.parentElement!.getBoundingClientRect();
      const letters=el.querySelector<SVGSVGElement>('.lettering svg')!.getBoundingClientRect();
      return r.left>=box.left && r.right<=box.right && letters.width>0 &&
        letters.left>=r.left && letters.right<=r.right+.5 &&
        el.getClientRects().length===1;
    });
    expect(fits,'wordmark at '+width).toBe(true);
  }
});

test('the potential well and page margins respect visibility and reduced motion',async({page})=>{
  const logo=page.locator('h1 .well');
  const still='/images/well-cel.webp';
  const loop='/images/well-cel-loop.webp';
  await expect(logo).toHaveAttribute('src',loop);
  await expect(logo).toHaveJSProperty('naturalWidth',224);
  await expect(page.locator('footer .well')).toHaveAttribute('src',still);
  await expect(page.locator('main .atmosphere')).toHaveCount(7);
  const first=page.locator('.hero .atmosphere g').first();
  await expect(first).toHaveCSS('animation-play-state','running');
  const results=page.locator('#results .atmosphere g').first();
  await expect(results).toHaveCSS('animation-play-state','paused');
  await page.locator('#results h2').scrollIntoViewIfNeeded();
  await expect(logo).toHaveAttribute('src',still);
  await expect(first).toHaveCSS('animation-play-state','paused');
  await expect(results).toHaveCSS('animation-play-state','running');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(results).toHaveCSS('animation-name','none');
  await expect(page.locator('#results .light').first()).toHaveCSS('animation-name','none');
  await page.locator('h1').scrollIntoViewIfNeeded();
  await expect(logo).toHaveAttribute('src',still);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(logo).toHaveAttribute('src',loop);
});

test('local fonts cover the wordmark, manuscript, headings, controls and tables',async({page})=>{
  const fonts=await page.evaluate(async()=>{
    await document.fonts.ready;
    return Array.from(document.fonts)
      .filter(f=>f.status==='loaded')
      .map(f=>f.family.replace(/["']/g,'')+' '+f.style);
  });
  expect(fonts).toEqual(expect.arrayContaining([
    'Manrope normal','Source Serif 4 normal','Newsreader italic',
    'Inter normal','Inter italic','Plex normal',
  ]));
  for(const width of [1360,390]){
    await page.setViewportSize({width,height:900});
    const roles=[
      ['.wordmark','Manrope'],['.title, #abstract p, #method .overview, #navsim h2 + p','Source Serif 4'],
      ['h2','Newsreader'],['.authors, .score, .key, .camera-labels, .comparison table, #copy','Inter'],
      ['.time, .drive figcaption span:first-of-type','Plex']
    ];
    for(const [selector,font] of roles){
      const families=await page.locator(selector).evaluateAll(elements=>
        elements.map(el=>getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g,'')));
      expect([...new Set(families)],selector+' at '+width).toEqual([font]);
    }
    await expect(page.locator('h1 .wordmark')).toHaveCSS('font-weight','800');
    await expect(page.locator('.category th').first()).toHaveCSS('font-style','italic');
    const headings=await page.locator('h2').evaluateAll(elements=>
      elements.map(el=>getComputedStyle(el).fontStyle));
    expect(headings).toEqual(Array(6).fill('italic'));
    expect(await page.locator('pre').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    const arrow=page.locator('#table-nav .scroll-hint svg');
    if(width<=820)await expect(arrow).toBeVisible();
    else await expect(arrow).toBeHidden();
  }
});
