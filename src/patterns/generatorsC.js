import { lerp } from "../core/utils.js";

export const PATTERNS_C = (() => {
  // BEGIN imported code (generators + PATTERNS)
  /* eslint-disable */
  function mulberry32(a){return function(){var t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
  function hsv(h,s,v){s/=100;v/=100;let f=(n,k=(n+h/60)%6)=>v-v*s*Math.max(Math.min(k,4-k,1),0);return `rgb(${(255*f(5))|0},${(255*f(3))|0},${(255*f(1))|0})`}
  function svgWrap(inner,w,h){return `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' shape-rendering='geometricPrecision'>${inner}</svg>`}

  function gradientRidgeFill(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,ridges=p.ridges|0,amp=p.amp,curve=p.curve,hue=p.hue,la=p.lightAngle;
    let out='';
    for(let i=0;i<ridges;i++){
      const t=i/(ridges-1||1);
      const y0=(t*1.12-0.06)*h;
      let d=`M -40 ${y0.toFixed(2)}`;
      for(let x=-40;x<=w+40;x+=14){
        const y=y0 + Math.sin((x/curve)+i*0.45)*amp + Math.sin((x/(curve*0.55))+i*0.75)*amp*0.55 + (r()-0.5)*2.0;
        d+=` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue,55,80-(t*35));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${(1.6-0.8*t).toFixed(2)}" opacity="${(0.70-0.55*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }

  function noiseIslands(p){
    // Uses feTurbulence approach in original prototype; keep as-is (SVG filters)
    const w=p.w,h=p.h,freq=p.freq,oct=p.octaves|0,seed=p.seed|0,th=p.threshold,con=p.contrast,landHue=p.landHue,waterHue=p.waterHue,coast=p.coastRoughness;
    const id = `n${seed}_${Math.floor(freq*10000)}_${oct}`;
    const land=hsv(landHue,60,55);
    const water=hsv(waterHue,65,40);
    const inner = `
      <defs>
        <filter id="${id}">
          <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${oct}" seed="${seed}" />
          <feColorMatrix type="matrix" values="
            ${con} 0 0 0 0
            0 ${con} 0 0 0
            0 0 ${con} 0 0
            0 0 0 1 0" />
        </filter>
        <mask id="${id}m">
          <rect width="${w}" height="${h}" fill="white" filter="url(#${id})"/>
        </mask>
      </defs>
      <rect width="${w}" height="${h}" fill="${water}" opacity="0.35"/>
      <rect width="${w}" height="${h}" fill="${land}" mask="url(#${id}m)" opacity="0.40"/>
    `;
    return svgWrap(inner,w,h);
  }

  function craterField(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,count=p.count|0,rad0=p.rad0,rad1=p.rad1,hue=p.hue;
    let out='';
    for(let i=0;i<count;i++){
      const t=r();
      const rr=lerp(rad0,rad1,t);
      const x=r()*w, y=r()*h;
      const col=hsv(hue,40,70-(t*30));
      out += `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${rr.toFixed(2)}" fill="none" stroke="${col}" stroke-width="${(1.2-0.6*t).toFixed(2)}" opacity="${(0.35+0.35*(1-t)).toFixed(3)}" />`;
      out += `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(rr*0.55).toFixed(2)}" fill="rgba(255,255,255,0.10)" opacity="${(0.10+0.18*(1-t)).toFixed(3)}" />`;
    }
    return svgWrap(out,w,h);
  }

  function erosionLines(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,lines=p.lines|0,step=p.step,turn=p.turn,hue=p.hue;
    let out='';
    for(let i=0;i<lines;i++){
      let x=r()*w, y=r()*h;
      let a=r()*Math.PI*2;
      let d=`M ${x.toFixed(2)} ${y.toFixed(2)}`;
      const it=200+(r()*200)|0;
      for(let k=0;k<it;k++){
        a += (r()-0.5)*turn;
        x += Math.cos(a)*step;
        y += Math.sin(a)*step;
        if(x<-30||x>w+30||y<-30||y>h+30) break;
        d += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const t=i/(lines-1||1);
      const col=hsv(hue,55,78-(t*30));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${(1.1-0.5*t).toFixed(2)}" opacity="${(0.55-0.40*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }

  function hexTopo(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,size=p.size,stroke=p.stroke,hue=p.hue;
    const dx=size*1.5, dy=Math.sqrt(3)*size;
    let out='';
    for(let y=-dy;y<h+dy;y+=dy){
      for(let x=-dx;x<w+dx;x+=dx){
        const xo = x + ((Math.floor(y/dy)%2)?dx*0.5:0);
        const cx=xo, cy=y;
        const pts=[];
        for(let i=0;i<6;i++){
          const a=Math.PI/3*i + Math.PI/6;
          pts.push([cx+Math.cos(a)*size, cy+Math.sin(a)*size]);
        }
        const t=r();
        const col=hsv(hue,45,55+30*t);
        out += `<polygon points="${pts.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ')}" fill="${col}" fill-opacity="${(0.12+0.25*t).toFixed(3)}" stroke="rgba(255,255,255,0.18)" stroke-width="${stroke}" />`;
      }
    }
    return svgWrap(out,w,h);
  }

  const PATTERNS={
    gradRidge:{
      label:'Gradient Ridge Fill',
      gen:gradientRidgeFill,
      supportsAngle:true,
      defaults:{w:720,h:320,ridges:24,amp:16,curve:70,hue:210,lightAngle:35,seed:1,angle:25,mode:'lean'},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['ridges','Ridges',6,60,1],
        ['amp','Amplitude',2,40,1],['curve','Curve Scale',30,140,1],['hue','Hue',0,360,1],
        ['lightAngle','Light Angle °',0,180,1],['seed','Seed',0,9999,1]
      ]
    },
    islands:{
      label:'Noise Islands (feTurbulence)',
      gen:noiseIslands,
      supportsAngle:false,
      defaults:{w:720,h:320,freq:0.008,octaves:4,seed:2,threshold:0.52,contrast:0.9,landHue:120,waterHue:205,coastRoughness:0},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],
        ['freq','Base Freq',0.002,0.03,0.001],['octaves','Octaves',1,8,1],['threshold','Threshold',0.05,0.95,0.01],
        ['contrast','Contrast',0.2,1.6,0.05],['landHue','Land Hue',0,360,1],['waterHue','Water Hue',0,360,1],
        ['coastRoughness','Coast Rough',0,1.5,0.05],['seed','Seed',0,9999,1]
      ]
    },
    craters:{
      label:'Crater Field',
      gen:craterField,
      supportsAngle:false,
      defaults:{w:720,h:320,count:55,rad0:6,rad1:42,hue:35,seed:3},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['count','Count',10,180,1],
        ['rad0','Min Radius',2,20,1],['rad1','Max Radius',10,90,1],['hue','Hue',0,360,1],
        ['seed','Seed',0,9999,1]
      ]
    },
    erosion:{
      label:'Erosion Lines',
      gen:erosionLines,
      supportsAngle:true,
      defaults:{w:720,h:320,lines:36,step:6,turn:0.45,hue:205,seed:4,angle:25,mode:'lean'},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['lines','Lines',6,120,1],
        ['step','Step',2,14,1],['turn','Turn',0.05,1.2,0.05],['hue','Hue',0,360,1],
        ['seed','Seed',0,9999,1]
      ]
    },
    hex:{
      label:'Hex Topo Tiles',
      gen:hexTopo,
      supportsAngle:false,
      defaults:{w:720,h:320,size:18,stroke:1,hue:230,seed:5},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['size','Hex Size',8,40,1],
        ['stroke','Stroke',0.5,3,0.5],['hue','Hue',0,360,1],['seed','Seed',0,9999,1]
      ]
    }
  };
  /* eslint-enable */
  // END imported code
  return PATTERNS;
})();

/* ===========================
   Merge patterns (handle name collisions safely)
=========================== */
function mergePatterns(...objs){
  const out = {};
  for(const obj of objs){
    for(const [k,v] of Object.entries(obj)){
      if(!out[k]) out[k]=v;
      else out[`${k}_2`]=v;
    }
  }
  return out;
}
