'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {cellAtPoint,cellsBetween,projectIssue,needsDraftConfirmation}=require('./editor.js');
const {createProject}=require('./engine.js');
test('sparse fast pointer samples fill every cell, in either direction',()=>{
  assert.deepEqual(cellsBetween({x:1,y:2},{x:8,y:2}),Array.from({length:8},(_,i)=>({x:i+1,y:2})));
  const diagonal=cellsBetween({x:20,y:12},{x:2,y:1});
  assert.equal(diagonal.length,19);assert.deepEqual(diagonal.at(-1),{x:2,y:1});
  for(let i=1;i<diagonal.length;i++){assert.ok(Math.abs(diagonal[i].x-diagonal[i-1].x)<=1);assert.ok(Math.abs(diagonal[i].y-diagonal[i-1].y)<=1);}
});
test('coordinates outside all four edges are ignored rather than painted on an edge',()=>{
  const rect={left:100,top:50,right:580,bottom:330,width:480,height:280};
  for(const [x,y]of [[99,100],[580,100],[120,49],[120,330]])assert.equal(cellAtPoint(x,y,rect),null);
  assert.deepEqual(cellAtPoint(579,329,rect),{x:23,y:13});
  assert.deepEqual(cellsBetween(null,{x:12,y:4}),[{x:12,y:4}]);
});
test('the shared test and download guard rejects both spikes and ground at spawn',()=>{
  const p=createProject();assert.equal(projectIssue(p),null);
  for(const tile of [1,3]){p.grid[p.spawn.y][p.spawn.x]=tile;assert.equal(projectIssue(p).tool,5);}
  p.grid.forEach(row=>row.forEach((tile,x)=>{if(tile===4)row[x]=0;}));
  assert.equal(projectIssue(p).tool,4);
});
test('deleting the last saved copy protects the remaining draft, including after reload',()=>{
  const starters=['cloud','forest','space'].map(createProject),draft=createProject();draft.name='Meu nível personalizado';
  const library=[{id:'saved-copy',project:structuredClone(draft)}];
  assert.equal(needsDraftConfirmation(createProject(),[],starters),false);
  assert.equal(needsDraftConfirmation(draft,library,starters),false);
  library.pop();assert.equal(needsDraftConfirmation(draft,library,starters),true);
  assert.equal(needsDraftConfirmation(JSON.parse(JSON.stringify(draft)),[],starters),true);
});
