import test from "node:test";
import assert from "node:assert/strict";
import {classes,spawn,bounds,fromSave,hasMagic,attackDamage,strike,rotations,inTrialCourt,joystickVector,healingWard,startingCoins,shops,shopAction,extendWard,magicTraining} from "./core.mjs";

test("lição e desbloqueio do Arqueiro concordam sobre sua escola e suas flechas",()=>{
  const {lesson,notice}=magicTraining(classes.find(c=>c.id==="arqueiro"));
  for(const text of [lesson,notice]) assert.match(text,/Natureza e Precisão · flechas de fogo, gelo e luz/);
  assert.match(lesson,/Tecla T .*armadilha.*desacelera.*furtividade/);
  assert.doesNotMatch(magicTraining(classes.find(c=>c.id==="cavaleiro")).lesson,/Tecla T/);
});

test("defesas mais curtas não encerram antes da hora a proteção da placa",()=>{
  const [,plate]=shops.ferreiro;
  const cls=classes[1], player={hp:cls.hp,mana:cls.mana,stock:{placa:1}};
  assert.ok(shopAction(player,cls,plate,"use",10).changed);
  healingWard([player],cls.hp,11);
  extendWard(player,5,12);
  extendWard(player,8,13);
  assert.equal(player.wardUntil,25);
  extendWard(player,5,24);
  assert.equal(player.wardUntil,29);
});

test("compra, venda e consumo preservam saldo e ração quando a vida está cheia",()=>{
  const cls=classes[0], player={coins:startingCoins,stock:{},hp:cls.hp,mana:cls.mana};
  const [ration]=shops.mercado;
  assert.ok(shopAction(player,cls,ration,"buy",0).changed);
  assert.equal(player.coins,startingCoins-ration.price);
  assert.deepEqual(shopAction(player,cls,ration,"use",0),{message:"Vida cheia"});
  assert.equal(player.stock.racao,1);
  player.hp-=20;
  assert.match(shopAction(player,cls,ration,"use",0).message,/\+20 de vida/);
  assert.equal(player.stock.racao,0);
  assert.equal(player.hp,cls.hp);
  shopAction(player,cls,ration,"buy",0);shopAction(player,cls,ration,"sell",0);
  assert.equal(player.coins,startingCoins-ration.price*1.5);
});

test("depois de aprimorar a arma, o ferreiro não vende outra pedra",()=>{
  const [stone]=shops.ferreiro;
  const cls=classes[0], player={hp:cls.hp,mana:cls.mana,coins:40,stock:{}};
  assert.ok(shopAction(player,cls,stone,"buy",0).changed);
  assert.ok(shopAction(player,cls,stone,"use",0).changed);
  assert.deepEqual(shopAction(player,cls,stone,"buy",0),{message:"Equipamento já aprimorado."});
  assert.equal(player.coins,20);
  assert.equal(player.stock.pedra,0);
  assert.equal(player.forge,true);
});

test("luz curativa protege todos por quatro segundos mesmo com vida cheia",()=>{
  const player={hp:168}, ally={hp:100,maxHp:100};
  assert.equal(healingWard([player,ally],168,2),false);
  assert.deepEqual([player,ally],[{hp:168,wardUntil:6},{hp:100,maxHp:100,wardUntil:6}]);
  ally.hp=79;
  assert.equal(healingWard([player,ally],168,7),true);
  assert.deepEqual(ally,{hp:100,maxHp:100,wardUntil:11});
});

test("joystick ignora movimento perto do centro e mantém aceleração analógica",()=>{
  assert.deepEqual(joystickVector(.08,.08),{x:0,y:0});
  assert.deepEqual(joystickVector(0,-1.5),{x:0,y:-1});
  assert.ok(Math.abs(joystickVector(.59,0).x-.5)<1e-6);
});

test("o portão para a estrada e o exterior do pátio ficam fora do desafio",()=>{
  assert.equal(inTrialCourt(spawn),true);
  assert.equal(inTrialCourt({x:0,z:25}),true);
  for(const p of [{x:0,z:25.1},{x:18,z:6},{x:-18,z:6},{x:0,z:-11}]) assert.equal(inTrialCourt(p),false);
});

test("cinco classes e apenas Mago e Paladino começam com magia",()=>{
  assert.deepEqual(classes.map(c=>c.name),["Mago","Paladino","Cavaleiro","Arqueiro","Bárbaro"]);
  assert.deepEqual(classes.filter(c=>hasMagic(c,{})).map(c=>c.id),["mago","paladino"]);
  assert.ok(classes.every(c=>hasMagic(c,{learned:true}) && c.stats.length===5));
  assert.deepEqual(rotations.mago,["fire","ice","lightning"]);
  assert.deepEqual(rotations.arqueiro,["fire","ice","light"]);
});

test("progresso válido mantém identidade, magia, aprimoramento e posição",()=>{
  const data={classId:"cavaleiro",name:"Íria",x:12,z:68,yaw:2,learned:true,forge:true};
  assert.deepEqual(fromSave(JSON.stringify(data)),{...data,coins:startingCoins,stock:{}});
  assert.deepEqual(fromSave(JSON.stringify({...data,coins:0,stock:{racao:2,mana:-1,invalido:1}})),{...data,coins:0,stock:{racao:2}});
  assert.equal(fromSave('{"classId":"extra","name":"Íria"}'),null);
  assert.equal(fromSave("dados inválidos"),null);
  assert.deepEqual(fromSave(JSON.stringify({...data,x:200,z:undefined})),{...data,x:bounds.maxX,z:spawn.z,coins:startingCoins,stock:{}});
});

test("fúria aumenta com vida baixa, dobra o dano e ignora ataques enquanto ativa",()=>{
  const cls=classes.find(c=>c.id==="barbaro");
  const p={hp:cls.hp/2,furyUntil:10};
  assert.ok(attackDamage(cls,p,11)>cls.damage);
  assert.ok(Math.abs(attackDamage(cls,p,9)-attackDamage(cls,p,11)*2)<=1);
  assert.deepEqual(strike(p,23,9),{damage:0,reflected:0});
  assert.equal(strike(p,23,10).damage,23);
});

test("muralha reflete dano e a proteção reduz dano recebido",()=>{
  const p={hp:100,shieldUntil:8,wardUntil:10};
  assert.deepEqual(strike(p,20,7.99),{damage:0,reflected:20});
  assert.equal(p.hp,100);
  assert.deepEqual(strike(p,20,8),{damage:9,reflected:0});
  assert.equal(p.hp,91);
});
