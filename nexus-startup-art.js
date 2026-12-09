/* NEXUS startup art: decorative, no runtime network or storage access. */
(function startupArt(doc, random = Math.random) {
  const host = doc.getElementById("storageStartup");
  if (!host || host.hidden || host.querySelector(".nx-launch-art")) return;
  const target = host.querySelector(".nexus-startup-content");
  if (!target) return;
  const c = (x,y,r,extra="") => `<circle cx="${x}" cy="${y}" r="${r}" ${extra}/>`;
  const p = (d,extra="") => `<path d="${d}" ${extra}/>`;
  const line = (x,y,X,Y,extra="") => `<path d="M${x} ${y}L${X} ${Y}" ${extra}/>`;
  const e = (x,y,rx,ry,extra="") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${extra}/>`;
  const rect = (x,y,w,h,extra="") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" ${extra}/>`;
  const g = (cls,body,extra="") => `<g class="${cls}" ${extra}>${body}</g>`;
  const seq = (n,f) => Array.from({length:n},(_,i)=>f(i)).join("");
  const fill = 'fill="currentColor" stroke="none"';
  const glow = 'stroke="var(--nx-gold)"';
  const earth = () => c(160,86,43,'fill="#153f50"') + e(160,86,18,43) + e(160,86,34,43) + e(160,86,43,18) + line(117,86,203,86) + p("M135 53l13 6 9 11-8 9-10 2-1 13-14-10-2-15z M169 54l19 10 5 15-12 8-8-5-5 14-8-14 2-17z M152 99l13 4 4 9-9 15-7-13z M185 109l10-4 4 8-12 5z",fill);
  const wave = (y,a,phase=0) => p(Array.from({length:61},(_,i)=>`${i?"L":"M"}${40+i*4} ${(y+a*Math.sin(i/5+phase)).toFixed(1)}`).join(" "));
  const orbit = (r,body) => g("nx-turn",c(160,86,r,'stroke-dasharray="3 7" opacity=".55"')+body);
  const stars = () => seq(24,i=>c(22+(i*71)%276,14+(i*37)%145,i%5===0?1.7:.8,'fill="currentColor" stroke="none" opacity=".5"'));
  const rows = [
    ["WX","地上気象","CLOUD & PRECIPITATION","79cce5",()=>g("nx-drift",p("M72 77Q52 77 53 62Q56 46 75 49Q83 26 108 43Q123 32 139 51Q160 49 164 66Q162 77 143 77Z",'fill="#284e60"')+p("M167 66Q150 66 153 53Q159 42 173 45Q187 26 204 44Q226 40 230 57Q230 66 217 66Z",'fill="#34576b"'))+g("nx-fall",seq(10,i=>line(67+i*16,91+(i%3)*9,60+i*16,108+(i%3)*9)))+c(240,39,15,glow)],
    ["UP CLM","高層気象・大気循環","JET STREAM","91c7ff",()=>seq(5,i=>g("nx-flow",p(`M15 ${37+i*20}Q75 ${4+i*20} 130 ${45+i*16}T305 ${32+i*20}`,'stroke-dasharray="15 5"'),`opacity="${.4+i*.1}"`))+p("M212 72l14-3-8-10",glow)],
    ["AST","天文・暦","PLANETARY ORBITS","a6baff",()=>stars()+c(160,86,13,'fill="#e8bb67" stroke="#ffe5a5"')+seq(4,i=>orbit(27+i*15,c(160,59-i*15,3+i*.65,fill)))],
    ["SW","宇宙天気","SOLAR WIND","ffc17a",()=>g("nx-breathe",c(73,86,30,'fill="#713e26"')+seq(12,i=>line(73+36*Math.cos(i*Math.PI/6),86+36*Math.sin(i*Math.PI/6),73+47*Math.cos(i*Math.PI/6),86+47*Math.sin(i*Math.PI/6),glow)))+g("nx-flow",seq(5,i=>p(`M110 ${48+i*18}Q160 ${40+i*18} 200 ${55+i*15}`,'stroke-dasharray="5 8"')))+c(238,86,23,'fill="#17495d"')+seq(3,i=>e(238,86,35+i*10,29+i*10,'opacity=".65"'))],
    ["AIR GHG","大気環境・温室効果ガス","ATMOSPHERIC PARTICLES","a8d8ad",()=>g("nx-drift",seq(26,i=>c(33+(i*53)%251,25+(i*31)%115,2+(i%4),i%3===0?glow:'opacity=".6"')))+g("nx-breathe",line(145,85,160,67)+line(160,67,175,85)+c(145,85,8,'fill="#53757c"')+c(160,67,10,'fill="#7e6258"')+c(175,85,8,'fill="#53757c"'))],
    ["SEA","海洋","OCEAN CURRENTS","6cdbe5",()=>g("nx-drift",seq(5,i=>wave(53+i*17,8+i*1.2,i*.8)))+g("nx-flow",p("M55 116Q100 73 155 98T270 59",'stroke-dasharray="9 6" '+glow))+p("M260 53l12 4-4 12",glow)],
    ["RIV WAT","河川・水資源","WATER CYCLE","78d4ef",()=>p("M22 117L75 35l36 59 28-37 42 60", 'fill="#244b51"')+p("M86 68Q126 98 158 101T223 130H295",'stroke-width="9" opacity=".22"')+g("nx-flow",p("M86 68Q126 98 158 101T223 130H295",'stroke-width="4" stroke-dasharray="8 7"'))+rect(222,93,39,25)+seq(3,i=>e(230+i*11,96,5,3))],
    ["EQ","地震・地球科学","SEISMIC WAVES","efba92",()=>c(100,86,50,'fill="#473d42"')+c(100,86,36,'fill="#805346"')+c(100,86,21,'fill="#d59152"')+g("nx-breathe",c(100,86,58,'stroke-dasharray="3 6"'))+g("nx-flow",p("M159 91h17l7-5 6 11 8-26 8 39 8-45 10 25 7-6 9 7h55",glow+' stroke-dasharray="160 8"'))],
    ["PWR SOL WND","電力・日射・風況","ENERGY SYSTEMS","e7d58a",()=>g("nx-drift",wave(119,14,0)+g("",wave(119,14,2.094),'stroke="#79b9ef"')+g("",wave(119,14,4.189),'stroke="#9ee0b1"'))+line(81,93,81,47)+g("nx-turn-local",seq(3,i=>p(`M81 47l${24*Math.cos(i*2.094)} ${24*Math.sin(i*2.094)}`,'stroke-width="3"')),'style="--nx-origin:81px 47px"')+p("M186 76l14-31h65l-14 31z M194 60h63 M214 45l-14 31 M236 45l-14 31",glow)],
    ["FIN TRD","経済・金融・貿易","GLOBAL MARKETS","a0e4b0",()=>seq(11,i=>rect(38+i*22,132-((i*37)%77+10),12,(i*37)%77+10,'fill="#32645d" stroke="none"'))+g("nx-flow",p("M38 108L62 97 84 110 106 80 128 93 150 64 172 80 194 58 216 65 238 39 262 31",glow+' stroke-width="2.5" stroke-dasharray="200 8"'))],
    ["BIO AGR SOIL","季節・生物・農林業・土壌","BIOSPHERE","b6d68e",()=>rect(28,109,264,41,'fill="#453c37" stroke="none"')+line(28,119,292,119,'stroke="#a2805b"')+g("nx-sway",line(160,120,160,38,'stroke-width="3"')+p("M160 68Q123 32 111 52Q117 80 160 78 M160 90Q199 55 213 68Q207 94 160 98 M160 49Q178 20 190 31Q192 52 160 58",fill),'style="--nx-origin:160px 120px"')+p("M160 120l-20 24m20-24 22 25m-22-25v29")],
    ["IND URB","産業・交通・都市","INFRASTRUCTURE","9cc5da",()=>seq(7,i=>rect(24+i*39,99-(i*19)%53,29,39+(i*19)%53,'fill="#254456"'))+seq(7,i=>seq(3,j=>rect(30+i*39,109-j*10,5,4,'fill="#8cc9c9" stroke="none"')))+line(15,145,305,145)+g("nx-drift",rect(70,129,64,12,'fill="#478e91"')+c(84,145,4,fill)+c(119,145,4,fill))],
    ["GLB ENV RES","全球観測・環境保全・天然資源","EARTH OBSERVATION","7cdec9",()=>earth()+orbit(67,c(160,19,5,fill)+rect(145,15,30,8,'fill="#426b75"'))+g("nx-turn",e(160,86,103,34,'transform="rotate(-27 160 86)"')+c(251,39,3,fill))],
    ["SOC LAB EDU","社会・公衆衛生・労働・教育","HUMAN SYSTEMS","c2b6ed",()=>seq(12,i=>{const x=56+(i%6)*42,y=54+Math.floor(i/6)*51;return g(i%3===0?"nx-breathe":"",c(x,y,6,fill)+p(`M${x-11} ${y+23}v-5q0-11 11-11t11 11v5Z`,fill),`style="--nx-origin:${x}px ${y}px"`)})+line(35,143,285,143,glow)],
    ["SCI ICT","科学技術・知的財産・通信","SCIENCE NETWORK","92d1ef",()=>g("nx-turn",seq(6,i=>e(160,86,65,21,`transform="rotate(${i*30} 160 86)" opacity=".65"`))+c(225,86,4,fill)+c(95,86,4,fill))+c(160,86,11,'fill="#508f8c"')+seq(4,i=>p(`M${22+i*8} 25h22v17h22M${298-i*8} 147h-22v-17h-22`,'opacity=".4"'))],
    ["RARE","オーロラ","AURORA OBSERVATORY","9bf5c0",()=>stars()+g("nx-sway",seq(8,i=>p(`M13 ${55+i*7}Q75 ${-18+i*9} 140 ${54+i*7}T310 ${26+i*8}`,`stroke-width="5" opacity="${.12+i*.065}"`)))+p("M10 152L72 112l32 23 42-41 42 40 38-17 84 35Z",'fill="#17343c" stroke="none"')],
    ["RARE","皆既日食","TOTAL SOLAR ECLIPSE","ffd7a0",()=>stars()+g("nx-breathe",seq(5,i=>c(160,86,44+i*6,`stroke-width="3" opacity="${.5-i*.085}"`)))+c(160,86,40,'fill="#f1c372"')+g("nx-drift-small",c(160,86,38,'fill="#101d2a" stroke="none"'))],
    ["RARE","流星群","METEOR SHOWER","c4e1ff",()=>stars()+g("nx-meteor",seq(8,i=>line(32+i*37,18+(i*19)%95,8+i*37,45+(i*19)%95,`stroke-width="${1+i%3}" opacity=".8"`)))+p("M12 153Q160 91 308 153",'fill="#17394b"')],
    ["RARE","超新星","SUPERNOVA","ff9ebf",()=>stars()+g("nx-breathe",seq(6,i=>c(160,86,14+i*11,`opacity="${.8-i*.12}" stroke-dasharray="3 5"`))+seq(16,i=>line(160+20*Math.cos(i*Math.PI/8),86+20*Math.sin(i*Math.PI/8),160+62*Math.cos(i*Math.PI/8),86+62*Math.sin(i*Math.PI/8),glow)))+c(160,86,9,'fill="#fff0d7"')],
    ["RARE","NEXUS全観測網","NEXUS GRAND CONVERGENCE","e9d598",()=>stars()+earth()+g("nx-turn",seq(12,i=>{const x=160+69*Math.cos(i*Math.PI/6),y=86+69*Math.sin(i*Math.PI/6);return line(160,86,x,y,'opacity=".4"')+c(x,y,3,fill)+line(x,y,160+69*Math.cos((i+1)*Math.PI/6),86+69*Math.sin((i+1)*Math.PI/6),glow)}))+g("nx-breathe",c(160,86,77,'stroke-dasharray="1 5"'))]
  ];
  // Rare outcomes occupy exactly 6% of the unit interval. All 15 normal themes share 94%.
  const roll = random();
  const rareCutoffs = [.03,.045,.053,.058,.06];
  const rareIndex = rareCutoffs.findIndex(limit=>roll<limit);
  const index = rareIndex < 0 ? Math.min(14,Math.floor((roll-.06)/.94*15)) : 15+rareIndex;
  const [codes,title,english,color,draw] = rows[index];
  const isRare = index>=15;
  const style = doc.createElement("style");
  style.textContent = `
#storageStartup .nx-launch-art{--nx-gold:#f1d69c;position:relative;box-sizing:border-box;width:min(100%,340px);margin:0 auto 15px;padding:10px 12px 13px;border-radius:15px;background:radial-gradient(ellipse at 50% 42%,#24414e,#11232e 68%,#0c1a24);color:var(--nx-color);overflow:hidden;box-shadow:0 5px 20px #0c1a2420;font-family:system-ui,sans-serif;text-align:center}
#storageStartup .nx-launch-art svg{display:block;width:100%;height:auto;max-height:165px;overflow:hidden}
#storageStartup .nx-launch-art .nx-art-top{font-size:10px;letter-spacing:.11em;display:flex;justify-content:space-between;gap:5px;color:#c3d6dc}
#storageStartup .nx-launch-art .nx-art-title{font-size:15px;font-weight:650;color:#eef5f5}
#storageStartup .nx-launch-art .nx-art-en{font-size:10px;letter-spacing:.1em;color:#b1cbd2}
#storageStartup .nx-launch-art .nx-art-note{font-size:10px;color:#b1cbd2;margin-top:4px}
#storageStartup .nx-launch-art .nx-rare{color:var(--nx-gold);font-weight:700}
#storageStartup .nx-turn{transform-origin:160px 86px;animation:nx-art-turn 13s linear infinite}
#storageStartup .nx-turn-local{transform-origin:var(--nx-origin);animation:nx-art-turn 4s linear infinite}
#storageStartup .nx-breathe{transform-origin:var(--nx-origin,160px 86px);animation:nx-art-breathe 3.6s ease-in-out infinite}
#storageStartup .nx-drift{animation:nx-art-drift 4s ease-in-out infinite alternate}
#storageStartup .nx-drift-small{animation:nx-art-small 6s ease-in-out infinite alternate}
#storageStartup .nx-fall{animation:nx-art-fall 1.5s linear infinite}
#storageStartup .nx-flow{animation:nx-art-flow 3s linear infinite}
#storageStartup .nx-sway{transform-origin:var(--nx-origin,160px 86px);animation:nx-art-sway 4s ease-in-out infinite alternate}
#storageStartup .nx-meteor{animation:nx-art-meteor 2.8s ease-in-out infinite}
@keyframes nx-art-turn{to{transform:rotate(360deg)}}
@keyframes nx-art-breathe{0%,100%{opacity:.65;transform:scale(.96)}50%{opacity:1;transform:scale(1.04)}}
@keyframes nx-art-drift{from{transform:translateX(-9px)}to{transform:translateX(9px)}}
@keyframes nx-art-small{from{transform:translateX(-3px)}to{transform:translateX(3px)}}
@keyframes nx-art-fall{from{transform:translateY(-7px);opacity:.85}to{transform:translateY(12px);opacity:.3}}
@keyframes nx-art-flow{to{stroke-dashoffset:-48}}
@keyframes nx-art-sway{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
@keyframes nx-art-meteor{0%,100%{transform:translate(12px,-12px);opacity:.15}45%{opacity:1}85%{transform:translate(-15px,15px);opacity:.1}}
@media(prefers-reduced-motion:reduce){#storageStartup .nx-launch-art *{animation:none!important}}
@media(max-height:480px){#storageStartup .nx-launch-art svg{max-height:92px}#storageStartup .nx-launch-art{margin-bottom:6px;padding:5px 10px}}
`;
  const art = doc.createElement("div");
  art.className = "nx-launch-art";
  art.dataset.theme = String(index+1);
  art.dataset.categories = codes;
  art.style.setProperty("--nx-color", "#"+color);
  art.innerHTML = `<div class="nx-art-top"><span>NEXUS / OBSERVATORY</span><span class="${isRare?"nx-rare":""}">${isRare?"SPECIAL EDITION":String(index+1).padStart(2,"0")+" / 15"}</span></div><svg viewBox="0 0 320 172" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false">${seq(8,i=>line(20+i*40,10,20+i*40,162,'opacity=".07"'))}${seq(4,i=>line(12,25+i*40,308,25+i*40,'opacity=".07"'))}${draw()}</svg><div class="nx-art-title">${title}</div><div class="nx-art-en" lang="en">${english}</div><div class="nx-art-note">科学観測のイメージ演出・実測値ではありません</div>`;
  doc.head.appendChild(style);
  target.insertBefore(art,target.firstChild);
})(document);
