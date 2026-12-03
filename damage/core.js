(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.Damage=api})(typeof globalThis!=='undefined'?globalThis:this,()=>{
const traits={
 Stoic:{fear:15,hope:45,anger:15,calm:85,desc:'Stabilizes the group; strong defense.'},
 Empath:{fear:45,hope:65,anger:20,calm:45,desc:'Amplifies the emotional state of the group.'},
 Defiant:{fear:25,hope:35,anger:75,calm:40,desc:'Turns injuries and loss into offensive pressure.'},
 Optimist:{fear:20,hope:85,anger:10,calm:55,desc:'Restores hope after successful attacks.'},
 Protector:{fear:30,hope:60,anger:30,calm:70,desc:'Reduces incoming harm to surviving allies.'},
 Sensitive:{fear:75,hope:35,anger:25,calm:20,desc:'Fear fuels high-risk attacks.'}
};
const cards={
 pressure:{name:'Pressure',type:'attack',power:22,guard:0,desc:'Reliable direct pressure.'},
 rupture:{name:'Rupture',type:'attack',power:39,guard:0,desc:'Heavy attack, raises your own group fear.'},
 dread:{name:'Dread',type:'attack',power:15,guard:0,desc:'Raises fear in the enemy group.'},
 vengeance:{name:'Vengeance',type:'attack',power:20,guard:0,desc:'Extra power from anger and loss.'},
 resolve:{name:'Resolve',type:'guard',power:5,guard:30,desc:'Strong guard; restores composure.'},
 shelter:{name:'Shelter',type:'guard',power:8,guard:20,desc:'Protects the group and lowers fear.'},
 feint:{name:'Feint',type:'attack',power:24,guard:8,desc:'Partially bypasses enemy guard.'},
 rally:{name:'Rally',type:'support',power:9,guard:12,desc:'Raises hope, improves future attacks.'},
 gamble:{name:'Gamble',type:'attack',power:30,guard:0,desc:'Variable strength, from weak to devastating.'},
 mercy:{name:'Mercy',type:'support',power:0,guard:36,desc:'Forgo attacking to restore calm.'}
};
const names=['Mara Vale','Ivo Renn','Sera Dain','Noor Keir','Talin Voss','Ada Sorel','Elias Wynn','Juno Kade','Mika Sol','Rhea Cael','Orin Beck','Nia Ward','Luca Venn','Aris Hale','Tess Rook','Iris Dane'];
const keys=Object.keys(cards), tk=Object.keys(traits);
const clamp=(v,l=0,h=100)=>Math.max(l,Math.min(h,v)), copy=x=>JSON.parse(JSON.stringify(x));
const pick=(a,r)=>a[Math.floor(r()*a.length)];
function person(id,name,trait){return {id,name,trait,injury:0,dead:false,matches:0,treatment:0,partner:null}}
function starter(mode='solo'){const roster=names.slice(0,8).map((n,i)=>person('p'+i,n,tk[i%tk.length]));roster[0].partner='p1';roster[1].partner='p0';return {version:1,mode,credits:180,roster,selected:roster.slice(0,4).map(x=>x.id),unlocked:keys.slice(0,8),deck:['pressure','pressure','rupture','dread','resolve','resolve','shelter','feint','rally','vengeance','pressure','shelter'],rounds:0,wins:0,serial:8,memorial:[],active:null,history:[]}}
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function side(name,roster,deck,r){return {name,lives:roster.map(p=>({...copy(p),...Object.fromEntries(['fear','hope','anger','calm'].map(k=>[k,traits[p.trait][k]])),lines:[]})),pile:shuffle(deck,r),discard:[],hand:[],losses:0}}
function living(s){return s.lives.filter(p=>!p.dead)}
function draw(s,r){const limit=psychic(s).grief>=65?3:4;while(s.hand.length<limit){if(!s.pile.length){s.pile=shuffle(s.discard,r);s.discard=[]}if(!s.pile.length)break;s.hand.push(s.pile.pop())}}
function begin(p,difficulty='standard',r=Math.random){if(p.mode!=='solo'||p.active)throw Error('Cannot start');const selected=p.selected.map(id=>p.roster.find(x=>x.id===id)).filter(x=>x&&!x.dead&&!x.treatment&&x.injury<75);if(selected.length!==4||new Set(p.selected).size!==4)throw Error('Select four eligible Lives');if(p.deck.length!==12||p.deck.some(k=>!p.unlocked.includes(k)||!cards[k])||keys.some(k=>p.deck.filter(x=>x===k).length>3))throw Error('Build a legal 12-card deck');const aiDeck=difficulty==='hard'?['rupture','rupture','vengeance','dread','feint','feint','resolve','resolve','shelter','rally','gamble','pressure']:difficulty==='easy'?['pressure','pressure','pressure','shelter','shelter','rally','rally','resolve','dread','feint','mercy','mercy']:['pressure','rupture','rupture','dread','resolve','shelter','feint','rally','vengeance','pressure','shelter','resolve'];const ai=Array.from({length:4},(_,i)=>person('a'+i,names[8+i],difficulty==='hard'?['Protector','Defiant','Empath','Stoic'][i]:tk[(i+2)%6]));const m={round:1,difficulty,player:side('You',selected,p.deck,r),ai:side('House Vesper',ai,aiDeck,r),log:['The doors close. Four Lives stand behind each seat.',openingTaunt],rivalLine:openingTaunt,done:false,winner:null};draw(m.player,r);draw(m.ai,r);p.active=m;return m}
function mood(s){const a=living(s);const avg=k=>a.length?a.reduce((t,p)=>t+p[k],0)/a.length:0;return {fear:avg('fear'),hope:avg('hope'),anger:avg('anger'),calm:avg('calm')}}
// A contestant feels the emotional field of their Lives. Long-serving Lives
// carry greater psychic weight; grief persists independently of the survivors.
function psychic(s){
 const a=living(s),weight=x=>1+Math.min(2,Math.max(0,x.matches||0)/10);
 const total=a.reduce((n,x)=>n+weight(x),0);
 const avg=k=>total?a.reduce((n,x)=>n+(Number(x[k])||0)*weight(x),0)/total:0;
 const f=avg('fear'),h=avg('hope'),g=avg('anger'),c=avg('calm');
 const grief=clamp(Number(s.grief)||0);
 const fear=clamp(f+grief*.13-c*.12),hope=clamp(h-grief*.18),
 anger=clamp(g+grief*.12),calm=clamp(c-f*.10-grief*.15);
 const combination=[['Vengeance',anger,grief],['Panic',fear,anger],['Determination',hope,calm],['Despair',fear,grief],['Defiance',hope,anger],['Acceptance',grief,calm],['Courage',hope,fear]].map(([name,a,b])=>({name,strength:Math.min(a,b)})).sort((a,b)=>b.strength-a.strength)[0];
 const mode=combination.strength>=45?combination.name:null,synergy=combination.strength/100;
 return {fear,hope,anger,calm,grief,combination:mode,
 attackMultiplier:clamp(1+anger*.0025+hope*.001-fear*.0018-grief*.001+(mode==='Vengeance'||mode==='Defiance'?synergy*.10:mode==='Panic'||mode==='Despair'?-synergy*.08:0), .75,1.35),
 guardMultiplier:clamp(1+calm*.002+hope*.001-anger*.0018-fear*.001+(mode==='Determination'||mode==='Courage'?synergy*.08:mode==='Panic'?-synergy*.08:0),.75,1.3),
 supportMultiplier:clamp(1+hope*.003+calm*.001-grief*.0015+(mode==='Acceptance'||mode==='Determination'?synergy*.08:mode==='Despair'?-synergy*.08:0),.8,1.4),
 dreadResistance:clamp(1-calm*.003-hope*.002+fear*.0015,.55,1.2)};
}
function change(p,k,n){p[k]=clamp(p[k]+n)}
function pulse(s){s.grief=clamp((Number(s.grief)||0)-4);const a=living(s);const m=mood(s);for(const p of a){change(p,'fear',(m.fear-p.fear)*.09+(p.injury/100)*4);if(p.trait==='Stoic')for(const x of a){change(x,'fear',-2);change(x,'calm',2)}if(p.trait==='Empath')for(const x of a){change(x,'fear',(m.fear-45)*.07);change(x,'hope',(m.hope-45)*.07)}if(p.trait==='Defiant'&&p.injury>0)change(p,'anger',3);if(p.partner&&a.some(x=>x.id===p.partner))change(p,'calm',3)}}
function attack(s,k,r){const c=cards[k],m=mood(s);let n=c.power;if(c.type==='attack')n+=m.anger*.10+m.hope*.05-m.fear*.06 +living(s).filter(p=>p.trait==='Sensitive').length*m.fear*.04;if(k==='vengeance')n+=m.anger*.18+s.losses*5;if(k==='gamble')n+=(r()-.5)*42;if(k==='rupture')for(const p of living(s))change(p,'fear',7);return Math.max(0,Math.round(n*psychic(s).attackMultiplier))}
// Rival dialogue is separate from the Lives' own emotional reactions.
const openingTaunt='House Vesper: I hope you brought a better deck than that expression suggests.';
const retorts=['You talk too much.','Play your hand, Vesper.','Your confidence is showing.','We will see who is still smiling.'];
function rivalDialogue(m,ad,bd,pk,ak){
 const a=living(m.player),b=living(m.ai);
 let lines;
 if(!a.length)lines=['That is the match. You should have folded.'];
 else if(!b.length)lines=['Enjoy your victory. Next time will be different.'];
 else if(m.player.losses>m.ai.losses&&bd>0)lines=['Your strategy is falling apart.','Still think you have this under control?','You are running out of options.'];
 else if(ad>bd+12)lines=['A lucky hand. Do not get comfortable.','Enjoy that little victory.','I see you finally found a useful card.'];
 else if(bd>ad+12)lines=['Predictable. Absolutely predictable.','That was your best response?','You might want to rethink that deck.'];
 else if(cards[pk].guard>=20)lines=['Hiding behind your defenses again?','All that caution, and for what?','Are you here to play or stall?'];
 else if(cards[ak].guard>=20)lines=['Did you honestly think I would leave myself exposed?','You telegraph every move.'];
 else lines=['Show me something I have not seen before.','You are not nearly as clever as you think.','I expected more of a challenge.'];
 const line='House Vesper: '+lines[(m.round-1)%lines.length];
 m.rivalLine=line;m.log.push(line);
}
function reply(p,index){const m=p.active;if(!m||m.done)throw Error('No active match');if(!Number.isInteger(index)||!retorts[index])throw Error('Invalid reply');if(m.replyRound===m.round)throw Error('Already replied this round');m.replyRound=m.round;m.playerLine='You: '+retorts[index];m.log.push(m.playerLine);m.log=m.log.slice(-100);}

function support(s,k){const f=psychic(s).supportMultiplier;for(const p of living(s)){if(k==='resolve'||k==='mercy'){change(p,'calm',14*f);change(p,'fear',-9*f)}if(k==='shelter'){change(p,'fear',-13*f);change(p,'hope',4*f)}if(k==='rally'){change(p,'hope',18*f);change(p,'calm',5*f)}}if(k==='mercy'||k==='rally')s.grief=clamp((Number(s.grief)||0)-8*f)}
function harm(s,target,amount,log){if(!target||!s.lives.includes(target)||target.dead||amount<=0)return;target.injury=clamp(target.injury+amount);change(target,'fear',amount*.65);change(target,'anger',amount*.27);change(target,'calm',-amount*.35);const dead=target.injury>=100;if(dead){target.dead=true;s.losses++;s.grief=clamp((Number(s.grief)||0)+38+Math.min(35,(target.matches||0)*2)+ (living(s).some(x=>x.partner===target.id)?12:0));target.lines=['The chamber falls silent.'];log.push('Life '+target.name+' has died.');for(const p of living(s)){change(p,'fear',p.partner===target.id?32:15);change(p,'hope',-15);change(p,'anger',p.trait==='Defiant'?24:10);change(p,'calm',-12);p.lines=[p.partner===target.id?'No... please, not them.':'We could be next.']}}else{target.lines=[target.fear>65?'Please. I don’t want to die.':target.trait==='Defiant'?'I can still stand.':'I need help.'];log.push('Life '+target.name+' takes '+amount+' injury ('+target.injury+' / 100).');for(const p of living(s).filter(x=>x!==target)){change(p,'fear',amount*.12);if(p.trait==='Protector')p.lines=['Stay with me. Look at me.']}}}
function chooseAI(m,r){const a=m.ai,p=m.player;const target=living(p).sort((x,y)=>y.injury-x.injury)[0];const exposed=living(a).some(x=>x.injury>55);let scores=a.hand.map((k,i)=>({i,k,score:cards[k].power+cards[k].guard*(exposed?.95:.38)+(k==='vengeance'?a.losses*6:0)+(r()-.5)*(m.difficulty==='easy'?55:16)}));scores.sort((x,y)=>y.score-x.score);return {index:scores[0].i,target:target.id}}
function play(p,index,targetId,r=Math.random){const m=p.active;if(!m||m.done)throw Error('No active match');const a=m.player,b=m.ai;if(!Number.isInteger(index)||!a.hand[index])throw Error('Invalid card');const target=living(b).find(x=>x.id===targetId);if(!target)throw Error('Choose one of the rival’s living Lives — contestants cannot take physical damage');const ai=chooseAI(m,r),at=living(a).find(x=>x.id===ai.target),pk=a.hand.splice(index,1)[0],ak=b.hand.splice(ai.index,1)[0];a.discard.push(pk);b.discard.push(ak);let ap=attack(a,pk,r),bp=attack(b,ak,r);const guard=(s,k,op)=>Math.round((cards[k].guard*(op==='feint'?.45:1)+mood(s).calm*.07+living(s).filter(x=>x.trait==='Protector').length*3)*psychic(s).guardMultiplier);const ad=Math.max(0,ap-guard(b,ak,pk)),bd=Math.max(0,bp-guard(a,pk,ak));m.log.push('ROUND '+m.round+' · You: '+cards[pk].name+' ('+ap+') / Vesper: '+cards[ak].name+' ('+bp+')');support(a,pk);support(b,ak);if(pk==='dread')for(const x of living(b))change(x,'fear',18*psychic(b).dreadResistance);if(ak==='dread')for(const x of living(a))change(x,'fear',18*psychic(a).dreadResistance);harm(b,target,ad,m.log);harm(a,at,bd,m.log);if(ad>0)for(const x of living(a).filter(x=>x.trait==='Optimist'))for(const y of living(a))change(y,'hope',5);if(bd>0)for(const x of living(b).filter(x=>x.trait==='Optimist'))for(const y of living(b))change(y,'hope',5);pulse(a);pulse(b);rivalDialogue(m,ad,bd,pk,ak);m.log=m.log.slice(-100);if(!living(a).length||!living(b).length||m.round>=18){const strength=s=>living(s).reduce((n,x)=>n+100-x.injury,0);m.winner=strength(a)===strength(b)?'draw':strength(a)>strength(b)?'player':'ai';m.done=true;return m}m.round++;draw(a,r);draw(b,r);return m}
function settle(p,forfeit=false){const m=p.active;if(!m||(!m.done&&!forfeit))throw Error('Match still active');if(forfeit){m.done=true;m.winner='ai';m.log.push('You concede. Existing injuries stand.')}for(const x of m.player.lives){const y=p.roster.find(z=>z.id===x.id);if(!y)continue;y.injury=x.injury;y.dead=x.dead;y.matches++;if(x.dead&&!p.memorial.some(z=>z.id===y.id))p.memorial.push(copy(y));if(!x.dead&&x.injury>=75)y.treatment=2;}p.selected=p.selected.filter(id=>p.roster.some(x=>x.id===id&&!x.dead&&!x.treatment&&x.injury<75));p.rounds++;if(m.winner==='player')p.wins++;const reward=forfeit?0:m.winner==='player'?100:m.winner==='draw'?60:45;p.credits+=reward;p.history.unshift({match:p.rounds,winner:m.winner,reward,losses:m.player.losses});p.active=null;return reward}
function recruit(p,r=Math.random){if(p.active||p.credits<50)throw Error('Recruitment unavailable');p.credits-=50;const id='p'+p.serial++;const x=person(id,pick(names,r)+' '+String(p.serial),pick(tk,r));p.roster.push(x);return x}
function emergency(p,r=Math.random){if(p.active||p.roster.filter(x=>!x.dead&&!x.treatment&&x.injury<75).length>=4)throw Error('Emergency relief not needed');const x=person('p'+p.serial++,pick(names,r)+' · Relief',pick(tk,r));p.roster.push(x);return x}
function admit(p,id){if(p.active)throw Error('Match active');const x=p.roster.find(z=>z.id===id);if(!x||x.dead||x.treatment||!x.injury||p.credits<20)throw Error('Cannot admit');p.credits-=20;x.treatment=Math.max(1,Math.ceil(x.injury/35));p.selected=p.selected.filter(i=>i!==id)}
function advance(p){if(p.active)throw Error('Match active');for(const x of p.roster)if(!x.dead&&x.treatment){x.injury=Math.max(0,x.injury-45);x.treatment--;if(x.treatment===0&&x.injury>0)x.treatment=1}}
function unlock(p,k){if(p.active||!cards[k]||p.unlocked.includes(k)||p.credits<60)throw Error('Cannot unlock');p.credits-=60;p.unlocked.push(k)}

// Grand arena: six contestants, independent tactical boards, persistent units and supports.
// Human Lives are never placed on the virtual field; breaches are the only direct injury route.
const houses=['House Vesper','House Meridian','House Obsidian','House Aurelia','House Zenith'];
const grandNames=['Mika Sol','Rhea Cael','Orin Beck','Nia Ward','Luca Venn','Aris Hale','Tess Rook','Iris Dane','Emry Voss','Jalen Ardent','Lira Morn','Kellan Sable','Riven Ash','Dara Quill','Niko Soren','Aven Ro','Soren Vail','Lyra Nox','Cassian Wren','Elara Fen'];
const unitProfiles={pressure:['Lancer',18,34],rupture:['Siege walker',30,22],dread:['Wraith',15,26],vengeance:['Revenant',23,30],feint:['Interceptor',21,27],gamble:['Wildcard',25,25]};
const supportProfiles={resolve:['Bulwark',32,3],shelter:['Aegis',24,3],rally:['Relay',12,3],mercy:['Sanctuary',36,2]};
function setupBoard(s,id){s.id=id;s.front=Array(5).fill(null);s.back=Array(5).fill(null);s.energy=3;s.grief=0;s.field=null;return s}
function beginGrand(p,difficulty='standard',r=Math.random){
 const m=begin(p,difficulty,r);m.kind='grand';m.player=setupBoard(m.player,'you');
 const base=m.ai.pile.concat(m.ai.hand,m.ai.discard);
 m.rivals=houses.map((name,i)=>setupBoard(side(name,Array.from({length:4},(_,j)=>person('g'+i+'-'+j,grandNames[i*4+j],tk[(i+j+2)%tk.length])),base,r),'house'+i));
 for(const rival of m.rivals)draw(rival,r);
 delete m.ai;m.log=['Six contestants enter the Sovereign arena. Deploy constructs and supports. Only a breach can harm a human Life.'];m.rivalLine='House Vesper: Try not to embarrass yourself.';m.lastEvents=[];m.field=null;return m
}
function grandSides(m){return [m.player,...m.rivals]}
function grandAlive(s){return living(s).length>0}
function grandCost(k,mode){return mode==='deploy'?(cards[k].power>=35?3:2):mode==='field'?3:1}
function grandActions(m,s,k,mode,foe,lane,life){
 if(!Number.isInteger(lane)||lane<0||lane>4)return 'Choose a lane';
 if(mode==='deploy'){if(!unitProfiles[k])return 'Choose an attack card';if(s.front[lane])return 'Front slot occupied'}
 else if(mode==='set'){if(!supportProfiles[k])return 'Choose a guard or support card';if(s.back[lane])return 'Support slot occupied'}
 else if(mode==='field'){if(!['vengeance','dread','rally','resolve'].includes(k))return 'This card cannot control the field'}
 else if(mode==='strike'){if(!unitProfiles[k])return 'Choose an attack card';if(!foe||foe===s||!grandAlive(foe))return 'Choose an active rival';if(!s.front[lane])return 'Deploy a construct in this lane first';if(!foe.front[lane]&&!living(foe).some(x=>x.id===life))return 'Select an exposed Life'}
 else return 'Choose an action';
 if(s.energy<grandCost(k,mode))return 'Not enough focus';return null
}
function grandLog(m,msg){m.log.push(msg);m.lastEvents.push(msg)}
function grandAttack(m,s,foe,lane,power,life,k){
 if(!grandAlive(foe))return;
 const guard=foe.back[lane];let shield=guard?guard.guard:0;
 if(foe.field==='resolve')shield+=6;if(k==='feint')shield=Math.floor(shield*.45);
 if(guard){guard.hp-=Math.max(1,Math.round(power*.5));if(guard.hp<=0){foe.back[lane]=null;grandLog(m,foe.name+' loses '+guard.name+' in lane '+(lane+1))}}
 let damage=Math.max(0,Math.round(power-shield*psychic(foe).guardMultiplier*.55));
 const unit=foe.front[lane];if(unit){unit.hp-=damage;grandLog(m,s.name+' hits '+foe.name+' '+unit.name+' for '+damage);if(unit.hp<=0){foe.front[lane]=null;grandLog(m,foe.name+' loses its '+unit.name)}return}
 const victim=living(foe).find(x=>x.id===life)||living(foe).sort((a,b)=>b.injury-a.injury)[0];
 if(victim&&damage>0){const n=Math.max(1,Math.round(damage*.72));harm(foe,victim,n,m.log);m.lastEvents.push('BREACH: '+victim.name+' takes '+n+' injury');if(k==='dread')for(const x of living(foe))change(x,'fear',12*psychic(foe).dreadResistance)}
}
function executeGrand(m,s,k,mode,foe,lane,life,r){
 s.energy-=grandCost(k,mode);
 if(mode==='deploy'){let [name,atk,hp]=unitProfiles[k];s.front[lane]={key:k,name,atk,hp,maxHp:hp};grandLog(m,s.name+' deploys '+name+' in lane '+(lane+1))}
 if(mode==='set'){let [name,guard,ttl]=supportProfiles[k];s.back[lane]={key:k,name,guard,hp:guard,ttl:ttl+1};support(s,k);grandLog(m,s.name+' establishes '+name)}
 if(mode==='field'){s.field=k;m.field={owner:s.id,key:k,ttl:4};for(const other of grandSides(m))if(other!==s)other.field=null;support(s,k);grandLog(m,s.name+' claims field control: '+cards[k].name)}
 if(mode==='strike'){let u=s.front[lane];let power=attack(s,k,r)+Math.round(u.atk*.55);if(s.field==='vengeance')power+=8;if(s.field==='dread')power+=4;grandAttack(m,s,foe,lane,power,life,k);if(foe.front[lane]){u.hp-=Math.round(foe.front[lane].atk*.3);if(u.hp<=0){s.front[lane]=null;grandLog(m,s.name+' loses its '+u.name+' to retaliation')}}}
}
function grandAI(m,s,r){
 if(!grandAlive(s))return;
 let foes=grandSides(m).filter(x=>x!==s&&grandAlive(x));if(!foes.length)return;
 let foe=foes[Math.floor(r()*foes.length)],opts=[];
 s.hand.forEach((k,i)=>{for(let lane=0;lane<5;lane++){
 for(let mode of ['deploy','set','strike','field']){
 let life=living(foe).sort((a,b)=>b.injury-a.injury)[0]?.id;
 if(grandActions(m,s,k,mode,foe,lane,life))continue;
 let score=mode==='deploy'?35+(s.front.filter(Boolean).length<2?25:0):mode==='set'?15+(s.front[lane]?12:0):mode==='strike'?42+(foe.front[lane]?0:20):17;
 if(mode==='strike'&&foe===m.player&&m.difficulty==='hard')score+=10;
 opts.push({i,k,mode,foe,lane,life,score:score+r()*20});
 }}});opts.sort((a,b)=>b.score-a.score);let a=opts[0];if(!a){s.energy=Math.min(6,s.energy+1);return}
 s.hand.splice(a.i,1);s.discard.push(a.k);executeGrand(m,s,a.k,a.mode,a.foe,a.lane,a.life,r)
}
function playGrand(p,index,mode,foeId,lane,life,r=Math.random){
 let m=p.active;if(!m||m.kind!=='grand'||m.done)throw Error('No active grand match');
 let s=m.player,k=s.hand[index],foe=m.rivals.find(x=>x.id===foeId);
 if(mode!=='pass'){if(!k)throw Error('Choose a card');let err=grandActions(m,s,k,mode,foe,lane,life);if(err)throw Error(err)}
 m.lastEvents=[];grandLog(m,'ROUND '+m.round);
 if(mode==='pass'){s.energy=Math.min(6,s.energy+2);grandLog(m,'You conserve focus.')}else{s.hand.splice(index,1);s.discard.push(k);executeGrand(m,s,k,mode,foe,lane,life,r)}
 for(let rival of m.rivals)grandAI(m,rival,r);
 for(const side of grandSides(m)){
 if(!grandAlive(side))continue;pulse(side);
 for(let i=0;i<5;i++){let b=side.back[i];if(b){if(b.key==='rally')for(const x of living(side))change(x,'hope',4);if(b.key==='mercy')for(const x of living(side))change(x,'fear',-3);if(--b.ttl<=0)side.back[i]=null}}
 side.energy=Math.min(6,side.energy+2);draw(side,r);
 }
 if(m.field&&--m.field.ttl<=0){grandSides(m).forEach(x=>x.field=null);m.field=null}
 const survivors=m.rivals.filter(grandAlive);m.rivalLine=(foe||survivors[0]||m.rivals[0]).name+': '+['You will regret that move.','Is that all you have?','The field belongs to me.','Your Lives look nervous.'][(m.round-1)%4];
 m.log=m.log.slice(-150);
 if(!grandAlive(s)||!survivors.length||m.round>=18){const strength=x=>living(x).reduce((n,y)=>n+100-y.injury,0)+x.front.filter(Boolean).length*5;const ranked=grandSides(m).sort((a,b)=>strength(b)-strength(a));m.winner=!grandAlive(s)?'ai':!survivors.length?'player':ranked[0]===s?(strength(s)===strength(ranked[1])?'draw':'player'):'ai';m.done=true}else m.round++;
 return m
}
return {traits,cards,starter,begin,play,settle,recruit,emergency,admit,advance,unlock,mood,psychic,living,reply,retorts,beginGrand,playGrand,grandActions,grandCost,unitProfiles,supportProfiles};
});