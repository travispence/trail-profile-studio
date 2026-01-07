import { clamp, lerp } from "../core/utils.js";

export const PATTERNS_B = (() => {
  // BEGIN imported code (generators + PATTERNS)
  /* eslint-disable */
  function mulberry32(a){return function(){var t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
  function hsv(h,s,v){s/=100;v/=100;let f=(n,k=(n+h/60)%6)=>v-v*s*Math.max(Math.min(k,4-k,1),0);return `rgb(${(255*f(5))|0},${(255*f(3))|0},${(255*f(1))|0})`}
  function svgWrap(inner,w,h){return `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' shape-rendering='geometricPrecision'>${inner}</svg>`}
  function contourFillBands(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,bands=p.bands|0,amp=p.amp,freqA=p.freqA,freqB=p.freqB,h0=p.hue0,h1=p.hue1;
    let out='';
    for(let i=0;i<bands;i++){
      const t=i/(bands-1||1);
      const y0=(t*1.05-0.02)*h;
      const a=amp*(0.65+0.55*(1-t));
      let d=`M -30 ${y0.toFixed(2)}`;
      for(let x=-30;x<=w+30;x+=18){
        const y=y0 + Math.sin((x/freqA)+i*0.5)*a*0.6 + Math.sin((x/freqB)+i*0.9)*a*0.35 + (r()-0.5)*2.0;
        d += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      d += ` L ${w+40} ${h+40} L -40 ${h+40} Z`;
      const hue=lerp(h0,h1,t);
      const col=hsv(hue,60,65-(t*20));
      out += `<path d="${d}" fill="${col}" fill-opacity="${(0.14+0.10*(1-t)).toFixed(3)}" stroke="rgba(255,255,255,0.16)" stroke-width="1.0" opacity="${(0.90-0.35*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }
  function flowFieldLines(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,lines=p.lines|0,ampA=p.ampA,ampB=p.ampB,freqA=p.freqA,freqB=p.freqB,hue=p.hue;
    let out='';
    for(let i=0;i<lines;i++){
      const t=i/(lines-1||1);
      const y0=(t*1.12-0.06)*h;
      let d=`M -30 ${y0.toFixed(2)}`;
      for(let x=-30;x<=w+30;x+=16){
        const y=y0 + Math.sin((x/freqA)+i*0.55)*ampA + Math.sin((x/freqB)+i*0.85)*ampB + (r()-0.5)*1.8;
        d += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue,55,78-(t*35));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.2" opacity="${(0.65-0.52*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }
  function crossBeddedDunes(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,layers=p.layers|0,gap=p.gap,amp=p.amp,pa=p.primaryAngle,ca=p.crossAngle,cop=p.crossOpacity,hue=p.hue,sat=p.sat;
    let out='';
    // primary
    for(let i=0;i<layers;i++){
      const t=i/(layers-1||1);
      const y0=(t*1.1-0.05)*h;
      let d=`M -40 ${y0.toFixed(2)}`;
      for(let x=-40;x<=w+40;x+=18){
        const y=y0 + Math.sin((x/70)+i*0.6)*amp + Math.sin((x/140)+i*0.9)*amp*0.55 + (r()-0.5)*2.0;
        d+=` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue,sat,78-(t*20));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.25" opacity="${(0.70-0.55*t).toFixed(3)}" />`;
    }
    // cross
    for(let i=0;i<Math.floor(layers*0.7);i++){
      const t=i/(Math.floor(layers*0.7)-1||1);
      const y0=(t*1.05-0.02)*h;
      let d=`M -40 ${y0.toFixed(2)}`;
      for(let x=-40;x<=w+40;x+=22){
        const y=y0 + Math.sin((x/55)+i*0.85)*amp*0.7 + Math.sin((x/110)+i*0.5)*amp*0.3 + (r()-0.5)*1.8;
        d+=` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue+10,sat,72-(t*18));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.05" opacity="${(cop*(0.65-0.45*t)).toFixed(3)}" />`;
    }
    // NOTE: original pattern uses angles in params; keep params in UI.
    return svgWrap(out,w,h);
  }
  function fracturedPolygons(p){
    const r=mulberry32(p.seed|0),cols=p.cols|0,rows=p.rows|0,size=p.size|0,jitter=p.jitter|0,stroke=p.stroke,h0=p.hue0,h1=p.hue1;
    const w=cols*size,h=rows*size;
    let out='';
    for(let y=0;y<rows;y++){
      for(let x=0;x<cols;x++){
        const x0=x*size,y0=y*size;
        const jx=(r()-0.5)*jitter*2, jy=(r()-0.5)*jitter*2;
        const pts=[
          [x0+jx,y0+jy],
          [x0+size+jx,y0+jy],
          [x0+size+jx,y0+size+jy],
          [x0+jx,y0+size+jy]
        ];
        const t=r();
        const hue=lerp(h0,h1,t);
        const col=hsv(hue,55,55+35*t);
        out += `<polygon points="${pts.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ')}" fill="${col}" fill-opacity="${(0.30+0.55*t).toFixed(3)}" stroke="rgba(255,255,255,0.14)" stroke-width="${stroke}" />`;
      }
    }
    return svgWrap(out,w,h);
  }
  function stippleDots(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,cols=p.cols|0,rows=p.rows|0,dot=p.dot,density=p.density,contrast=p.contrast,hue=p.hue;
    let out='';
    const stepX=w/cols, stepY=h/rows;
    for(let y=0;y<rows;y++){
      for(let x=0;x<cols;x++){
        const nx=x/(cols-1||1), ny=y/(rows-1||1);
        const n=Math.sin(nx*6.28*1.2 + ny*6.28*0.7) * 0.5 + 0.5;
        const pOn = clamp((n*contrast)*density, 0, 1);
        if(r() < pOn){
          const cx=(x+0.5)*stepX + (r()-0.5)*stepX*0.35;
          const cy=(y+0.5)*stepY + (r()-0.5)*stepY*0.35;
          const col=hsv(hue,55,75-(n*30));
          out += `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(dot*(0.55+0.75*r())).toFixed(2)}" fill="${col}" fill-opacity="${(0.20+0.55*pOn).toFixed(3)}" />`;
        }
      }
    }
    return svgWrap(out,w,h);
  }

  const PATTERNS = {
    contourBands:{
      label:'Contour Fill Bands',
      gen:contourFillBands,
      supportsAngle:false,
      defaults:{w:720,h:320,bands:8,amp:42,freqA:70,freqB:140,hue0:180,hue1:220,seed:1},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['bands','Bands',3,18,1],
        ['amp','Amplitude',2,120,1],['freqA','Freq A',20,200,1],['freqB','Freq B',20,240,1],
        ['hue0','Hue Start',0,360,1],['hue1','Hue End',0,360,1],['seed','Seed',0,9999,1]
      ]
    },
    flowLines:{
      label:'Flow Field Lines',
      gen:flowFieldLines,
      supportsAngle:true,
      defaults:{w:720,h:320,lines:42,ampA:12,ampB:7,freqA:60,freqB:90,hue:195,seed:2,angle:25,mode:'lean'},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['lines','Lines',6,140,1],
        ['ampA','Amp A',0,40,1],['ampB','Amp B',0,40,1],['freqA','Freq A',10,200,1],['freqB','Freq B',10,240,1],
        ['hue','Hue',0,360,1],['seed','Seed',0,9999,1]
      ]
    },
    crossDunes:{
      label:'Cross-Bedded Dunes',
      gen:crossBeddedDunes,
      supportsAngle:true,
      defaults:{w:720,h:320,layers:18,gap:14,amp:10,primaryAngle:20,crossAngle:110,crossOpacity:0.35,hue:35,sat:65,seed:3,mode:'lean',angle:20},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['layers','Layers',4,50,1],['gap','Gap',6,40,1],
        ['amp','Amplitude',2,40,1],['primaryAngle','Primary °',0,180,1],['crossAngle','Cross °',0,180,1],
        ['crossOpacity','Cross Opacity',0.05,0.8,0.05],['hue','Hue',0,360,1],['sat','Saturation %',0,100,1],['seed','Seed',0,9999,1]
      ]
    },
    fractured:{
      label:'Fractured Polygons',
      gen:fracturedPolygons,
      supportsAngle:false,
      defaults:{cols:28,rows:14,size:24,jitter:6,stroke:1,hue0:200,hue1:240,seed:4},
      controls:[
        ['cols','Cols',8,60,1],['rows','Rows',6,40,1],['size','Cell Size',12,48,1],
        ['jitter','Jitter',0,16,1],['stroke','Stroke',0.5,3,0.5],
        ['hue0','Hue Start',0,360,1],['hue1','Hue End',0,360,1],['seed','Seed',0,9999,1]
      ]
    },
    stipple:{
      label:'Stipple Dots',
      gen:stippleDots,
      supportsAngle:false,
      defaults:{w:720,h:320,cols:90,rows:40,dot:2.2,density:0.6,contrast:0.9,hue:200,seed:5},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['cols','Cols',30,160,1],['rows','Rows',20,120,1],
        ['dot','Dot Size',0.5,5,0.1],['density','Density',0.1,1.2,0.05],['contrast','Contrast',0,1.5,0.05],
        ['hue','Hue',0,360,1],['seed','Seed',0,9999,1]
      ]
    }
  };
  /* eslint-enable */
  // END imported code
  return PATTERNS;
})();

/* ---- from terrain-pattern-generator-2.html (trimmed before DOM wiring) ---- */
