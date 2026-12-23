import {drawings} from './drawings.mjs';
import {characters,heroNames} from './characters.mjs';

export const variants=[
 {id:'original',name:'RPG ilustrado',member:'paladin',characterName:'Paladino',tag:'PROPORÇÕES CLÁSSICAS',paper:'#dce4c7',ink:'#273e3c',description:'Paladino de armadura ornamentada, pose de guarda, volumes suaves e proporções clássicas de ilustração de RPG.'},
 ...drawings.map(d=>({...d,characterName:d.id==='ink'?'Feiticeira':heroNames[d.member]}))
];

export function variantSVG(source,id='original'){
 if(id==='original')return source;
 const drawing=drawings.find(d=>d.id===id);
 if(!drawing)throw new Error(`Desenho desconhecido: ${id}`);
 return drawing.svg;
}
export function variantPrompt(subject,id,dusk=false){
 const drawing=variants.find(v=>v.id===id)||variants[0];
 const description=id==='original'?(characters.find(c=>c.name===subject)?.description||'Elenco de RPG: paladino com espada e escudo, arqueira com arco e aljava e mago com chapéu e cajado.'):drawing.description;
 const lighting=dusk?'Luz fria de luar e ambiente noturno.':'Luz quente de amanhecer.';
 return `${id==='original'?subject:drawing.characterName} de fantasia medieval em desenho 2D, direção de arte ${drawing.name.toLowerCase()}. ${description} Arte de corpo inteiro, pose e proporções próprias, em um cenário de ruínas e floresta 3D com luz suave e profundidade de RPG 2.5D. ${lighting}`;
}
