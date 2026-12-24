// 측정용 저장 만들기: 맡김으로 y시즌 d일까지. 쓰임: node tools/playbot/mksave.js <시드> <구단 번호> <시즌> <일> <저장.json>
const SL=require(require('path').resolve(__dirname,'../../test/run.js'));const fs=require('fs');
const [seed,team,Y,D,out]=process.argv.slice(2);SL.newGame(+seed,+team,{arch:true,games:144});let S=SL.state();S.auto={};for(const k of Object.keys(SL.AUTO_KEYS||{}))S.auto[k]=true;
const step=()=>{SL.playDayAuto();if(SL.halfSeen)SL.halfSeen();for(const o of [...S.market.offers])SL.respondOffer(o.id,'reject');};
const winter=()=>{let g=0;while(S.phase==='offseason'&&g++<12){if(SL.autoRun)SL.autoRun();if(S.week<=2&&S.pendingFA.length&&SL.renewAll){const k=S.pendingFA.filter(id=>S.players[id]&&SL.keyReason(S.players[id]));if(k.length)SL.renewAll(k);}if(SL.draftTurn&&SL.draftTurn())SL.draftAuto();if(S.week>=SL.BAL.OFFSEASON_WEEKS)break;SL.advanceWeek();}let r=SL.startNewSeason();if(!r.ok){SL.autoFillUser();r=SL.startNewSeason();}S=SL.state();};
for(let y=1;y<+Y;y++){let n=0;while(S.phase==='season'&&n++<800)step();if(SL.finishPost)SL.finishPost();winter();}
let n=0;while(S.phase==='season'&&S.day<+D&&n++<400)step();fs.writeFileSync(out,SL.serialize());const ut=SL.userTeam();console.log(out,ut.name,'시즌',S.season,'일',S.day,ut.rec.w+'-'+ut.rec.l,'주전',SL.starterAvg(ut).toFixed(1));
