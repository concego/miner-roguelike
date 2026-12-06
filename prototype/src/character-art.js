const NS='http://www.w3.org/2000/svg';
const el=(tag,attrs={})=>{const node=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));return node;};

const LOOKS={
 fox:{fur:'#d86d35',light:'#ffd8a5',dark:'#71351f',cloth:'#39b9a0',accent:'#ffca4f',ears:'fox',nose:'muzzle',job:'adventurer'},
 human:{fur:'#cf956c',light:'#f0c7a4',dark:'#46342d',cloth:'#247e91',accent:'#f2a849',ears:'human',nose:'human',job:'hero'},
 dwarf:{fur:'#bd8060',light:'#eac2a2',dark:'#5d3125',cloth:'#526477',accent:'#d89b52',ears:'human',nose:'human',job:'dwarf'},
 canary:{fur:'#ffd24b',light:'#fff0a2',dark:'#9b7027',cloth:'#488e83',accent:'#f08b45',ears:'bird',nose:'beak',job:'scout'},
 wanda:{fur:'#cb956b',light:'#f2c5a3',dark:'#6d4d39',cloth:'#557d52',accent:'#a9c978',ears:'human',nose:'human',job:'druid'},
 blake:{fur:'#8f5935',light:'#e0b888',dark:'#442b21',cloth:'#805139',accent:'#d49c54',ears:'bear',nose:'bear',job:'smith'},
 felix:{fur:'#e38b3f',light:'#ffd49e',dark:'#85461f',cloth:'#583e83',accent:'#9de4d3',ears:'cat',nose:'cat',job:'mage'},
 karha:{fur:'#262a34',light:'#555967',dark:'#171923',cloth:'#394454',accent:'#f6cf4f',ears:'crow',nose:'beak',job:'treasure'},
};

function addShape(svg,tag,attrs){const node=el(tag,attrs);svg.append(node);return node;}
function path(svg,d,fill,stroke='none',width=1){return addShape(svg,'path',{d,fill,stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'});}
function circle(svg,cx,cy,r,fill,stroke='none',width=1){return addShape(svg,'circle',{cx,cy,r,fill,stroke,'stroke-width':width});}
function drawEars(svg,kind,color,inner){
 if(kind==='fox'||kind==='cat'||kind==='crow'||kind==='bear'){
   path(svg,'M24 42 L25 12 Q39 15 44 37 Z',color,'#2b2630',2);path(svg,'M76 37 Q82 15 95 12 L96 43 Z',color,'#2b2630',2);
   if(kind==='fox'||kind==='cat'){path(svg,'M31 34 L31 21 Q39 24 40 35 Z',inner);path(svg,'M81 35 Q84 24 91 21 L89 35 Z',inner);}
   if(kind==='bear'){circle(svg,34,34,11,color,'#2b2630',2);circle(svg,86,34,11,color,'#2b2630',2);circle(svg,34,34,5,inner);circle(svg,86,34,5,inner);}
   if(kind==='crow'){path(svg,'M28 40 L28 17 Q40 20 44 39 Z','#424653');path(svg,'M77 39 Q82 20 94 17 L94 40 Z','#424653');}
 } else if(kind==='bird'){
   path(svg,'M31 35 Q29 19 40 13 Q42 26 49 34 Z',color,'#2b2630',2);path(svg,'M53 34 Q61 25 63 13 Q76 21 71 38 Z',color,'#2b2630',2);
 }
}
function drawClothing(svg,look,job){
 const c=look.cloth,a=look.accent;
 if(job==='dwarf'){
  path(svg,'M12 103 Q17 72 39 68 L50 76 L61 68 Q84 73 90 103 L83 112 L17 112 Z',c,'#2c3540',3);
  path(svg,'M35 73 L50 88 L65 73 L60 111 L40 111 Z','#c7d0d3','#43505a',2);
  path(svg,'M42 91 L58 91 L60 101 L40 101 Z',a,'#614a34',2);
 } else if(job==='mage'){
  path(svg,'M14 108 Q18 72 39 66 L50 78 L62 66 Q84 72 88 108 L77 114 L22 114 Z',c,'#30233f',3);
  path(svg,'M50 81 L42 90 L50 101 L58 90 Z',a,'#e2d6ff',2);
  circle(svg,50,90,3,'#f8e7a1');
 } else if(job==='druid'){
  path(svg,'M12 108 Q20 70 40 67 L50 77 L61 67 Q83 72 89 108 Q71 116 50 111 Q29 116 12 108 Z',c,'#334d37',3);
  path(svg,'M38 73 L50 84 L62 73 L57 111 L43 111 Z','#7f995e','#d0d8a0',2);
  path(svg,'M32 91 Q50 85 68 91', 'none','#a7bd77',3);
 } else if(job==='smith'){
  path(svg,'M12 108 Q16 76 39 69 L50 78 L61 69 Q84 76 89 108 L78 114 L22 114 Z',c,'#563422',3);
  path(svg,'M31 77 L50 88 L69 77 L64 111 L36 111 Z','#b8804d','#e4bf77',2);
  path(svg,'M42 94 L58 94 L60 105 L40 105 Z','#d9b267','#69472c',2);
 } else if(job==='treasure'){
  path(svg,'M13 107 Q18 74 40 68 L50 78 L62 68 Q84 74 89 107 L77 114 L22 114 Z',c,'#242936',3);
  path(svg,'M30 81 Q50 91 70 81', 'none',a,4);circle(svg,50,93,6,a,'#fff1ab',2);circle(svg,31,87,4,'#ffe886');circle(svg,69,87,4,'#ffe886');
 } else if(job==='adventurer'){
  path(svg,'M13 108 Q18 73 39 67 L50 78 L61 67 Q83 72 89 108 L79 114 L21 114 Z',c,'#263f46',3);
  path(svg,'M35 72 L50 84 L65 72 L62 112 L38 112 Z','#427b56','#d3a350',2);
  path(svg,'M21 72 L13 48 L30 42 L39 71 Z','#94704a','#4c3a2b',2);path(svg,'M14 49 L28 44 L22 63 Z','#c9a15e');
  path(svg,'M39 82 L61 82','none',a,3);circle(svg,61,82,3,a);
 } else if(job==='scout'){
  path(svg,'M13 108 Q20 74 39 68 L50 79 L61 68 Q82 75 88 108 L78 114 L22 114 Z',c,'#314e49',3);
  path(svg,'M40 77 L50 88 L60 77 L58 110 L42 110 Z',a,'#8a5f2c',2);
  path(svg,'M26 80 Q50 72 74 80','none','#e5ca68',3);
 } else if(job==='hero'){
  path(svg,'M13 108 Q18 72 40 67 L50 78 L61 67 Q83 73 89 108 L78 114 L22 114 Z',c,'#233843',3);
  path(svg,'M34 74 L50 85 L66 74 L61 111 L39 111 Z',a,'#44373b',2);
  path(svg,'M39 82 L50 94 L61 82','none','#fff0c9',3);
 } else {
  path(svg,'M13 108 Q18 73 40 67 L50 78 L61 67 Q83 73 89 108 L78 114 L22 114 Z',c,'#303544',3);
  path(svg,'M34 75 L50 86 L66 75 L61 112 L39 112 Z',a,'#493d4b',2);
 }
}
function drawHead(svg,id,look,gender){
 const isBird=look.nose==='beak';
 drawEars(svg,look.ears,look.fur,look.light);
 const faceY=isBird?43:42;
 addShape(svg,'ellipse',{cx:60,cy:faceY,rx:isBird?25:27,ry:isBird?30:32,fill:look.fur,stroke:'#2b2630','stroke-width':2});
 if(look.nose==='muzzle'){
  addShape(svg,'ellipse',{cx:60,cy:58,rx:17,ry:12,fill:look.light});path(svg,'M51 54 Q60 48 69 54 Q66 65 60 68 Q54 65 51 54 Z',look.light);
  path(svg,'M57 55 Q60 53 63 55 L60 59 Z',look.dark);path(svg,'M60 59 Q59 64 55 65 M60 59 Q61 64 65 65','none',look.dark,1.5);
 }else if(look.nose==='beak'){
  path(svg,'M51 51 Q60 47 70 51 L60 67 Z',look.accent,'#7d5927',1.5);
 }else if(look.nose==='cat'){
  addShape(svg,'ellipse',{cx:60,cy:58,rx:17,ry:11,fill:look.light});path(svg,'M57 55 L63 55 L60 59 Z','#b66a65');path(svg,'M60 59 Q57 64 53 63 M60 59 Q63 64 67 63','none',look.dark,1.5);
 }else if(look.nose==='bear'){
  addShape(svg,'ellipse',{cx:60,cy:59,rx:18,ry:13,fill:look.light});addShape(svg,'ellipse',{cx:60,cy:55,rx:8,ry:5,fill:look.dark});
 }else{
  path(svg,'M56 54 Q60 50 64 54 L60 59 Z',look.dark);
 }
 circle(svg,49,45,3.2,'#fff9ed');circle(svg,71,45,3.2,'#fff9ed');circle(svg,50,45,1.6,'#282631');circle(svg,72,45,1.6,'#282631');
 if(id==='dwarf' && gender==='male'){
  path(svg,'M36 54 Q39 73 60 82 Q81 73 84 54 L77 66 L72 75 L60 82 L48 75 L43 66 Z',look.dark,'#38251e',2);
  path(svg,'M48 72 L54 78 L50 83 M72 72 L66 78 L70 83','none',look.accent,2);
 } else if((id==='dwarf'&&gender==='female')||(id==='fox'&&gender==='female')||(id==='human'&&gender==='female')||(id==='canary'&&gender==='female')){
  path(svg,'M34 39 Q34 14 59 16 Q84 16 86 39 L80 29 Q65 22 42 29 Z',look.dark,'#2b2630',2);
  path(svg,'M37 40 Q29 62 38 80 M83 40 Q91 62 82 80','none',look.dark,5);
  if(id==='dwarf') {path(svg,'M35 55 Q25 67 35 80 M85 55 Q95 67 85 80','none',look.accent,3);circle(svg,34,80,4,look.accent);circle(svg,86,80,4,look.accent);}
 }else if(id==='dwarf'&&gender==='male'){
  path(svg,'M34 37 Q38 16 60 17 Q82 17 86 37 L79 28 Q60 23 41 28 Z',look.dark,'#2b2630',2);
 }else if(id==='wanda'){
  path(svg,'M34 38 Q37 14 60 16 Q83 17 86 39 L79 28 Q61 22 41 29 Z',look.dark,'#2b2630',2);
  path(svg,'M38 41 Q34 58 41 70 M82 41 Q86 58 79 70','none','#d5b48a',3);
 }else if(id==='blake'){
  path(svg,'M35 32 Q39 15 60 17 Q81 15 85 32 L79 24 Q60 20 41 24 Z',look.dark,'#38251e',2);
 }else if(id==='felix'){
  path(svg,'M34 33 Q34 8 61 10 Q85 12 87 33 L81 25 Q63 18 41 25 Z',look.dark,'#302541',2);
  path(svg,'M30 18 Q60 10 90 18 L84 23 Q60 18 36 23 Z',look.cloth,'#302541',2);
  path(svg,'M43 10 Q60 -3 77 10 Q72 13 60 13 Q48 13 43 10 Z',look.accent,'#48345f',2);
 }else if(id==='karha'){
  path(svg,'M35 35 Q32 13 58 14 Q83 14 86 35 L80 25 Q60 20 41 26 Z',look.dark,'#181923',2);
  circle(svg,39,35,4,look.accent,'#fff1ab',2);circle(svg,81,35,4,look.accent,'#fff1ab',2);circle(svg,60,16,4,'#fff2a7','#fff',1);
 }
 if(id==='fox'){
  path(svg,'M37 31 Q60 15 83 31 Q76 25 60 25 Q45 25 37 31 Z','#5b3628');
  circle(svg,77,61,3,look.accent,'#fff0a6',1);
 }
 if(id==='canary'){
  if(gender==='male')path(svg,'M40 29 Q43 8 51 19 Q58 1 64 18 Q73 6 78 29','none',look.accent,5);
  else path(svg,'M42 26 Q51 13 58 23 M62 23 Q69 14 76 27','none',look.accent,3);
  path(svg,'M42 62 Q60 71 78 62','none','#d99339',2);
 }
 if(id==='fox'&&gender==='male'){
  path(svg,'M36 35 Q39 13 61 16 Q76 16 84 31 Q72 24 58 24 Q46 25 36 35 Z',look.dark,'#2b2630',2);
  path(svg,'M46 25 Q39 13 47 10 Q54 16 56 24','none',look.accent,3);
 }
 if(id==='human'&&gender==='male')path(svg,'M36 34 Q38 15 60 16 Q82 15 84 34 L78 25 Q60 20 42 25 Z',look.dark,'#30272a',2);
 if(id==='human'&&gender==='female')path(svg,'M34 37 Q37 13 60 15 Q83 15 86 37 L80 27 Q61 20 40 28 Z',look.dark,'#30272a',2);
}

export function createCharacterPortrait(id,{gender='female',size=112,label=''}={}){
 const look=LOOKS[id]||LOOKS.human;const svg=el('svg',{viewBox:'0 0 100 120',width:size,height:size,role:label?'img':'presentation','aria-hidden':label?'false':'true','aria-label':label,focusable:'false',class:'character-portrait'});
 addShape(svg,'rect',{x:2,y:2,width:96,height:116,rx:23,fill:'#101c27',stroke:'#476274','stroke-width':2});
 circle(svg,50,54,41,'#20313d');
 drawClothing(svg,look,look.job);
 path(svg,'M43 65 L43 76 L50 82 L57 76 L57 65 Z',look.light,'#2b2630',2);
 drawHead(svg,id,look,gender);
 if(id==='fox'){
  path(svg,'M15 74 Q5 67 10 56 Q16 67 24 66','none','#d99551',6);circle(svg,10,56,3,'#f2c34e');
 }
 if(id==='blake'){
  path(svg,'M77 75 L90 56 L95 59 L83 80 Z','#97734b','#4f3c2c',2);path(svg,'M89 56 L93 45 L99 49 L95 59 Z','#b9c5c6','#4f3c2c',2);
 }
 if(id==='wanda'){
  path(svg,'M15 115 Q17 95 23 86 M23 91 Q13 89 13 82 M21 98 Q31 95 31 87','none','#a4bb72',3);circle(svg,13,82,3,'#b9d58b');circle(svg,31,87,3,'#b9d58b');
 }
 if(id==='karha'){
  circle(svg,19,91,5,'#ffe67d','#fff2ae',2);circle(svg,82,98,4,'#f7d14b','#fff2ae',2);path(svg,'M76 85 Q84 74 90 84','none','#ffd64d',3);
 }
 return svg;
}
