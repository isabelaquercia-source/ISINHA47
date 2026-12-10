'use strict';
(function(root) {
  function cellAtPoint(x, y, rect) {
    if (x < rect.left || y < rect.top || x >= rect.right || y >= rect.bottom) return null;
    return {x:Math.floor((x-rect.left)/rect.width*24), y:Math.floor((y-rect.top)/rect.height*14)};
  }
  // Bresenham connects sparse pointer samples without leaving holes in a stroke.
  function cellsBetween(from, to) {
    if (!from) return [to];
    let {x,y}=from;
    const dx=Math.abs(to.x-x), dy=-Math.abs(to.y-y), sx=x<to.x?1:-1, sy=y<to.y?1:-1;
    let error=dx+dy;
    const cells=[];
    while (true) {
      cells.push({x,y});
      if (x===to.x && y===to.y) return cells;
      const twice=2*error;
      if (twice>=dy) {error+=dy;x+=sx;}
      if (twice<=dx) {error+=dx;y+=sy;}
    }
  }
  function projectIssue(project) {
    if (!project.grid.flat().includes(4)) return {tool:4,message:'Falta a bandeira de chegada. Selecione a bandeira e coloque-a em um quadrado do cenário.'};
    if ([1,3].includes(project.grid[project.spawn.y][project.spawn.x])) return {tool:5,message:'O herói precisa de um espaço livre para começar. Mova o herói ou apague a peça no início.'};
    return null;
  }
  function needsDraftConfirmation(project,library,starters) {
    const current=JSON.stringify(project);
    return !starters.some(starter=>JSON.stringify(starter)===current)
      && !library.some(item=>JSON.stringify(item.project)===current);
  }
  const api={cellAtPoint,cellsBetween,projectIssue,needsDraftConfirmation};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else Object.assign(root,api);
})(typeof window!=='undefined'?window:globalThis);
