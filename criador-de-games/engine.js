/* Shared by the studio and the standalone game export. No external runtime. */
(function (root) {
  'use strict';
  function createProject(template = 'cloud') {
    const grid = Array.from({ length: 14 }, () => Array(24).fill(0));
    const floor = (y, from, to) => { for (let x = from; x <= to; x++) grid[y][x] = 1; };
    floor(13, 0, 23);
    if (template === 'forest') {
      floor(11, 3, 6); floor(9, 8, 11); floor(7, 13, 16); floor(9, 18, 20); floor(11, 21, 23);
      [[4, 10], [9, 8], [14, 6], [19, 8], [22, 10]].forEach(([x,y]) => grid[y][x] = 2);
      grid[12][12] = 3; grid[12][13] = 3; grid[10][23] = 4;
    } else if (template === 'space') {
      floor(11, 3, 5); floor(9, 7, 9); floor(7, 11, 14); floor(6, 16, 19); floor(10, 20, 23);
      floor(8, 17, 18);
      [[4, 10], [8, 8], [12, 6], [17, 5], [21, 9]].forEach(([x,y]) => grid[y][x] = 2);
      grid[12][10] = 3; grid[12][11] = 3; grid[9][23] = 4;
    } else {
      floor(11, 3, 5); floor(9, 7, 9); floor(7, 11, 14); floor(6, 16, 19); floor(10, 20, 23);
      [[4, 10], [8, 8], [12, 6], [17, 5], [21, 9]].forEach(([x,y]) => grid[y][x] = 2);
      grid[12][13] = 3; grid[12][14] = 3; grid[9][23] = 4;
    }
    return { version: 1, name: { cloud:'Aventura nas nuvens', forest:'Floresta encantada', space:'Missão espacial' }[template] || 'Meu game', theme: template, color:'#ed7152', difficulty:'normal', spawn:{x:1,y:12}, grid };
  }
  function validateProject(data) {
    if (!data || data.version !== 1 || !Array.isArray(data.grid) || data.grid.length !== 14 || !data.grid.every(row => Array.isArray(row) && row.length === 24 && row.every(n => Number.isInteger(n) && n >= 0 && n <= 4))) return null;
    if (!data.spawn || !Number.isInteger(data.spawn.x) || !Number.isInteger(data.spawn.y) || data.spawn.x < 0 || data.spawn.x > 23 || data.spawn.y < 0 || data.spawn.y > 13) return null;
    return { version:1, name:typeof data.name === 'string' ? data.name.slice(0,45) : 'Meu game', theme:['cloud','forest','space'].includes(data.theme) ? data.theme : 'cloud', color:/^#[\da-f]{6}$/i.test(data.color) ? data.color : '#ed7152', difficulty:['easy','normal','hard'].includes(data.difficulty) ? data.difficulty : 'normal', spawn:{...data.spawn}, grid:data.grid.map(row=>[...row]) };
  }
  class GameEngine {
    static themes = {
      cloud: { sky:'#dceef0', far:'#c8dfe0', near:'#bed7d8', grass:'#a9c988', grassLight:'#c6dda9', dirt:'#c1a684', dirtDark:'#ad9373', cloud:'#f5fbf9', ink:'#718d86' },
      forest: { sky:'#dce9d2', far:'#c2d7b6', near:'#aac7a4', grass:'#83ad78', grassLight:'#b0cf8d', dirt:'#a38e6c', dirtDark:'#8e7c5e', cloud:'#eef4df', ink:'#5a7b57' },
      space: { sky:'#302e4e', far:'#3f3b60', near:'#51496d', grass:'#aa99cf', grassLight:'#c8b9e8', dirt:'#746489', dirtDark:'#615373', cloud:'#73678f', ink:'#c4b5df' }
    };
    constructor(canvas, onState = () => {}) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.onState = onState; this.mode = 'edit'; this.keys = new Set(); this.running = false; this.paused = false; this.frame = null;
      this.keyDown = e => {
        if (this.mode !== 'play' || /INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
        if (['ArrowLeft','ArrowRight','ArrowUp','Space','KeyA','KeyD','KeyW','KeyR','KeyP'].includes(e.code)) e.preventDefault();
        if (e.code === 'KeyR' && !e.repeat) { this.play(this.project); return; }
        if (e.code === 'KeyP' && !e.repeat) { this.togglePause(); return; }
        if (!this.keys.has(e.code) && ['Space','ArrowUp','KeyW'].includes(e.code)) this.jumpQueued = true;
        this.keys.add(e.code);
      };
      this.keyUp = e => this.keys.delete(e.code);
      this.blur = () => { this.keys.clear(); if (this.mode === 'play' && this.running && !this.paused) this.togglePause(); };
      window.addEventListener('keydown', this.keyDown); window.addEventListener('keyup', this.keyUp); window.addEventListener('blur',this.blur);
    }
    setProject(project) { this.project = JSON.parse(JSON.stringify(project)); this.draw(); }
    stop() { cancelAnimationFrame(this.frame); this.running = false; this.mode = 'edit'; this.keys.clear(); this.paused = false; }
    play(project) {
      this.stop(); this.setProject(project); this.mode = 'play'; this.running = true; this.collected = new Set(); this.total = project.grid.flat().filter(n=>n===2).length; this.jumpQueued = false;
      this.player = {x:project.spawn.x*40+7,y:project.spawn.y*40+5,w:26,h:34,vx:0,vy:0,grounded:false,facing:1}; this.lastTime = 0; this.accumulator = 0;
      this.coyoteFrames=0; this.jumpBuffer=0; this.jumpAge=0;
      this.onState({ type:'start', count:0, total:this.total }); this.draw();
      const tick = now => {
        if (!this.running) return;
        if (!this.paused) {
          if (!this.lastTime) this.lastTime = now;
          this.accumulator += Math.min(now-this.lastTime, 80); this.lastTime = now;
          while (this.accumulator >= 1000/60 && this.running) { this.update(); this.accumulator -= 1000/60; }
          this.draw();
        } else this.lastTime = now;
        this.frame = requestAnimationFrame(tick);
      };
      this.frame = requestAnimationFrame(tick);
    }
    togglePause() { if (!this.running) return; this.paused = !this.paused; this.keys.clear(); this.jumpQueued = false; this.jumpBuffer=0; this.canvas.focus({preventScroll:true}); this.onState({type:'pause', paused:this.paused}); }
    press(code, pressed) { if (pressed) { if (!this.keys.has(code) && code==='Space') this.jumpQueued=true; this.keys.add(code); } else this.keys.delete(code); }
    overlaps(a,b) { return a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y; }
    solids() {
      const list=[]; this.project.grid.forEach((row,y)=>row.forEach((tile,x)=>{if(tile===1)list.push({x:x*40,y:y*40,w:40,h:40});})); return list;
    }
    update() {
      if (!this.running || this.paused) return;
      const p=this.player, cfg=this.project, speed={easy:3.1,normal:3.7,hard:4.7}[cfg.difficulty];
      p.vx=(Number(this.keys.has('ArrowRight')||this.keys.has('KeyD'))-Number(this.keys.has('ArrowLeft')||this.keys.has('KeyA')))*speed;
      if(p.vx)p.facing=Math.sign(p.vx);
      this.coyoteFrames=p.grounded?5:Math.max(0,(this.coyoteFrames||0)-1);
      this.jumpBuffer=this.jumpQueued?7:Math.max(0,(this.jumpBuffer||0)-1);
      if(this.jumpBuffer>0 && (p.grounded || this.coyoteFrames>0)) {
        p.vy=cfg.theme==='space' ? -10.5 : -12.7; p.grounded=false;
        this.coyoteFrames=0; this.jumpBuffer=0; this.jumpAge=0;
      }
      this.jumpAge=(this.jumpAge||0)+1;
      const holdingJump=['Space','ArrowUp','KeyW'].some(key=>this.keys.has(key));
      if(p.vy< -7 && this.jumpAge>=6 && !holdingJump)p.vy=-7;
      this.jumpQueued=false; p.vy=Math.min(p.vy+(cfg.theme==='space'?.36:cfg.theme==='forest'?.58:.54),15);
      const blocks=this.solids(); p.x+=p.vx;
      for(const b of blocks)if(this.overlaps(p,b)){if(p.vx>0)p.x=b.x-p.w;else if(p.vx<0)p.x=b.x+b.w;}
      p.x=Math.max(0,Math.min(960-p.w,p.x)); p.y+=p.vy; p.grounded=false;
      for(const b of blocks)if(this.overlaps(p,b)){if(p.vy>0){p.y=b.y-p.h;p.grounded=true;}else if(p.vy<0)p.y=b.y+b.h;p.vy=0;}
      if(p.y>600) {this.finish(false,'Opa! O herói caiu. Tente outro salto.');return;}
      cfg.grid.forEach((row,y)=>row.forEach((tile,x)=>{
        if(!this.running)return;
        const target={x:x*40+7,y:y*40+7,w:26,h:31}; if(!this.overlaps(p,target))return;
        if(tile===2 && !this.collected.has(`${x},${y}`)) {this.collected.add(`${x},${y}`);this.onState({type:'score',count:this.collected.size,total:this.total});}
        if(tile===3)this.finish(false,'Os espinhos pegaram você. Respire e tente de novo!');
        if(tile===4){const left=this.total-this.collected.size;if(left<=0)this.finish(true,'Você chegou à bandeira!');else this.onState({type:'hint',message:left===1?'Falta 1 estrela.':`Faltam ${left} estrelas.`});}
      }));
    }
    finish(won,message) {this.running=false;this.keys.clear();this.onState({type:'finish',won,message});}
    drawHero(x,y,color,facing=1) {
      const c=this.ctx; c.fillStyle='#183d3620';c.fillRect(x-3,y+33,32,5);c.fillStyle=color;c.fillRect(x+1,y+5,24,22);c.fillRect(x-3,y+15,5,10);c.fillRect(x+25,y+15,5,10);
      c.fillStyle='#f6cca4';c.fillRect(x+5,y+9,16,10);c.fillStyle='#273e37';c.fillRect(x+(facing===1?11:7),y+12,3,4);c.fillRect(x+(facing===1?18:14),y+12,3,4);
      c.fillStyle=color;c.fillRect(x+4,y,18,8);c.fillStyle='#354c49';c.fillRect(x+3,y+27,8,7);c.fillRect(x+16,y+27,8,7);c.fillStyle='#ffffff50';c.fillRect(x+4,y+20,5,4);
    }
    draw() {
      if(!this.project)return;
      const c=this.ctx,t=GameEngine.themes[this.project.theme]||GameEngine.themes.cloud;c.clearRect(0,0,960,560);c.fillStyle=t.sky;c.fillRect(0,0,960,560);
      if(this.project.theme==='space') {
        c.fillStyle='#ddd5f0';for(let i=0;i<46;i++){const x=(i*137+41)%950,y=(i*79+27)%440;c.globalAlpha=.25+(i%3)*.2;c.fillRect(x,y,i%4===0?4:2,i%4===0?4:2);}c.globalAlpha=1;
        c.fillStyle='#b4a1d0';c.beginPath();c.arc(758,118,52,0,Math.PI*2);c.fill();c.fillStyle='#9a86b7';c.fillRect(741,95,15,13);c.fillRect(774,121,22,15);c.strokeStyle='#d3c5e3';c.lineWidth=7;c.beginPath();c.ellipse(758,118,79,15,-.4,0,Math.PI*2);c.stroke();
      } else {
        c.fillStyle=t.cloud;[[95,110,1],[385,64,.7],[735,175,.9],[530,205,.45]].forEach(([x,y,s])=>{c.fillRect(x,y,100*s,22*s);c.fillRect(x+17*s,y-17*s,56*s,25*s);c.fillRect(x+37*s,y-29*s,26*s,30*s);});
      }
      c.fillStyle=t.far;c.beginPath();c.moveTo(0,370);[[100,310],[220,350],[390,235],[580,330],[730,270],[960,370]].forEach(p=>c.lineTo(...p));c.lineTo(960,560);c.lineTo(0,560);c.fill();
      c.fillStyle=t.near;c.beginPath();c.moveTo(0,460);[[140,390],[270,422],[450,360],[610,414],[820,360],[960,400]].forEach(p=>c.lineTo(...p));c.lineTo(960,560);c.lineTo(0,560);c.fill();
      if(this.project.theme==='forest'){for(let i=0;i<7;i++){const x=i*155+25,y=310+(i%3)*30;c.fillStyle='#94b591';c.fillRect(x+15,y+35,12,95);c.fillStyle=i%2?'#8faf88':'#9cbc91';c.beginPath();c.moveTo(x-15,y+70);c.lineTo(x+21,y);c.lineTo(x+57,y+70);c.fill();}}
      this.project.grid.forEach((row,y)=>row.forEach((tile,x)=>{const px=x*40,py=y*40;
        if(tile===1){c.fillStyle=t.dirt;c.fillRect(px,py,40,40);c.fillStyle=t.dirtDark;c.fillRect(px+8+(x%2)*10,py+22,5,5);c.fillRect(px+27,py+32,4,4);if(y===0||this.project.grid[y-1][x]!==1){c.fillStyle=t.grass;c.fillRect(px,py,40,10);c.fillRect(px+4,py+8,7,6);c.fillRect(px+26,py+7,6,5);c.fillStyle=t.grassLight;c.fillRect(px,py,40,4);}}
        if(tile===2 && !(this.mode==='play'&&this.collected?.has(`${x},${y}`))){c.fillStyle='#f6dc81';c.fillRect(px+13,py+4,14,5);c.fillStyle='#e8b64f';c.beginPath();[[20,4],[24,13],[34,16],[27,24],[28,34],[20,29],[11,34],[12,24],[5,16],[16,13]].forEach(([a,b],i)=>i?c.lineTo(px+a,py+b):c.moveTo(px+a,py+b));c.closePath();c.fill();c.fillStyle='#ffe5a3';c.fillRect(px+17,py+12,5,9);}
        if(tile===3){c.fillStyle='#748d91';for(let i=0;i<2;i++){c.beginPath();c.moveTo(px+i*20,py+39);c.lineTo(px+10+i*20,py+10);c.lineTo(px+20+i*20,py+39);c.fill();c.fillStyle='#a5b9b5';c.beginPath();c.moveTo(px+i*20+1,py+38);c.lineTo(px+10+i*20,py+10);c.lineTo(px+10+i*20,py+38);c.fill();c.fillStyle='#748d91';}}
        if(tile===4){c.fillStyle='#f9f6db';c.fillRect(px+10,py+1,4,39);c.fillStyle='#e58468';c.fillRect(px+14,py+2,23,14);c.fillRect(px+14,py+15,15,5);c.fillStyle='#c26e58';c.fillRect(px+10,py+36,10,4);}
      }));
      if(this.mode==='edit'){
        if(this.showGrid){c.strokeStyle=this.project.theme==='space'?'#ffffff0b':'#315f4e0c';c.lineWidth=1;for(let x=40;x<960;x+=40){c.beginPath();c.moveTo(x,0);c.lineTo(x,560);c.stroke();}for(let y=40;y<560;y+=40){c.beginPath();c.moveTo(0,y);c.lineTo(960,y);c.stroke();}}
        const s=this.project.spawn;this.drawHero(s.x*40+7,s.y*40+5,this.project.color);
        c.fillStyle=t.ink;c.font='bold 9px sans-serif';c.textAlign='center';c.fillText('INÍCIO',s.x*40+20,s.y*40-6);
        if(this.hover){c.fillStyle=this.tool===0?'#dc70563b':'#f6ffee45';c.fillRect(this.hover.x*40,this.hover.y*40,40,40);c.strokeStyle=this.tool===0?'#c46e55':'#6b9461';c.lineWidth=2;c.strokeRect(this.hover.x*40+1,this.hover.y*40+1,38,38);}
      }else if(this.player)this.drawHero(this.player.x,this.player.y,this.project.color,this.player.facing);
    }
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={createProject,validateProject,GameEngine};
  else Object.assign(root,{createProject,validateProject,GameEngine});
})(typeof window!=='undefined'?window:globalThis);
