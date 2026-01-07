export const PATTERNS_A = (() => {
  // BEGIN imported code (generators + PATTERNS)
  // NOTE: This block is copied from your file logic; no simplification.
  // It defines functions (mountainLayers, contourLines, polarRings, duneBands, lowPoly, layeredNoise, ridgeField, flowMap)
  // and `const PATTERNS = {...}`.
  /* eslint-disable */
  function mulberry32(a){return function(){var t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
  function randn(r){let u=0,v=0;while(u===0)u=r();while(v===0)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
  function hsv(h,s,v){s/=100;v/=100;let f=(n,k=(n+h/60)%6)=>v-v*s*Math.max(Math.min(k,4-k,1),0);return `rgb(${(255*f(5))|0},${(255*f(3))|0},${(255*f(1))|0})`}
  function svgWrap(inner,w,h,viewBox){return `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='${viewBox||`0 0 ${w} ${h}`}' shape-rendering='geometricPrecision'>${inner}</svg>`}
  function noise2D(r,x,y){return (Math.sin(x*12.9898+y*78.233+r()*43758.5453)%1+1)%1}
  function mountainLayers(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,layers=p.layers|0,amp=p.amp,shift=p.shift, hue=p.hue, sat=p.sat, vscale=p.vscale||1;
    let out='';
    for(let i=0;i<layers;i++){
      const t=i/(layers-1||1);
      const yBase = (0.15+t*0.85)*h;
      const a = amp*(1-t*0.6)*vscale;
      let d=`M 0 ${yBase.toFixed(2)}`;
      for(let x=0;x<=w;x+=12){
        const n = (randn(r))*0.5 + Math.sin((x/w)*Math.PI*2*(1+shift) + i*0.8)*0.6;
        const crest = -Math.abs(Math.sin((x/w)*Math.PI*(1.5+shift))) * a*0.9;
        const y=yBase + n*a*0.25 + crest;
        d+=` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      d+=` L ${w} ${h} L 0 ${h} Z`;
      const col=hsv(hue, sat, 80-(t*30));
      const fillOp=(0.12+0.18*(1-t));
      out+=`<path d="${d}" fill="${col}" fill-opacity="${fillOp.toFixed(3)}" stroke="rgba(255,255,255,0.45)" stroke-width="1.2" opacity="${(0.55-0.28*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }
  function contourLines(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,lines=p.lines|0,freq=p.freq,amp1=p.amp1,amp2=p.amp2,hue=p.hue,sat=p.sat,light=p.light;
    let out='';
    for(let i=0;i<lines;i++){
      const t=i/(lines-1||1);
      const y0=(t*1.1-0.05)*h;
      const a1=amp1*(1-t*0.7), a2=amp2*(0.8+0.4*t);
      let d=`M -20 ${y0.toFixed(2)}`;
      for(let x=-20;x<=w+20;x+=18){
        const y=y0 + Math.sin((x/freq)+i*0.5)*a1 + Math.sin((x/(freq*0.55))+i*0.9)*a2 + (r()-0.5)*2;
        d+=` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue,sat,light+(1-t)*35);
      out+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="1.2" opacity="${(0.65-0.45*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }
  function polarRings(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,r0=p.r0,rings=p.rings|0,segments=p.segments|0,hue=p.hue;
    const cx=w/2, cy=h/2;
    let out='';
    for(let i=0;i<rings;i++){
      const t=i/(rings-1||1);
      const rr=r0 + t*(Math.min(w,h)/2 - r0);
      let d='';
      for(let s=0;s<=segments;s++){
        const a=(s/segments)*Math.PI*2;
        const wob=(r()-0.5)*rr*0.03*(1-t);
        const x=cx+Math.cos(a)*(rr+wob);
        const y=cy+Math.sin(a)*(rr+wob);
        d += (s===0?`M ${x.toFixed(2)} ${y.toFixed(2)}`:` L ${x.toFixed(2)} ${y.toFixed(2)}`);
      }
      const col=hsv(hue,70,70-(t*20));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${(1.6-0.8*t).toFixed(2)}" opacity="${(0.70-0.55*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }
  function duneBands(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,bands=p.bands|0,hue=p.hue,sat=p.sat;
    let out='';
    for(let i=0;i<bands;i++){
      const t=i/(bands-1||1);
      const y0=(t*1.1-0.05)*h;
      let d=`M -30 ${y0.toFixed(2)}`;
      for(let x=-30;x<=w+30;x+=18){
        const y=y0 + Math.sin((x/65)+i*0.65)*12 + Math.sin((x/110)+i*0.9)*6 + (r()-0.5)*2.2;
        d+=` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue,sat,78-(t*25));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.4" opacity="${(0.70-0.55*t).toFixed(3)}"/>`;
    }
    // NOTE: supportsAngle is handled by the generator using p.angle/p.mode in the original UI; preserve as-is.
    return svgWrap(out,w,h);
  }
  function lowPoly(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,cols=p.cols|0,rows=p.rows|0,size=p.size|0,hue=p.hue;
    let out='';
    for(let y=0;y<rows;y++){
      for(let x=0;x<cols;x++){
        const x0=x*size, y0=y*size;
        const j= (r()-0.5)*size*0.5;
        const pts=[
          [x0+j,y0+j],
          [x0+size+j,y0+j],
          [x0+size+j,y0+size+j],
          [x0+j,y0+size+j]
        ];
        const t=r();
        const col=hsv(hue,50,55+35*t);
        out += `<polygon points="${pts.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ')}" fill="${col}" fill-opacity="${(0.35+0.45*t).toFixed(3)}" stroke="rgba(255,255,255,0.08)" />`;
      }
    }
    return svgWrap(out,w,h);
  }
  function layeredNoise(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,layers=p.layers|0,hue=p.hue,sat=p.sat;
    let out='';
    for(let i=0;i<layers;i++){
      const t=i/(layers-1||1);
      const col=hsv(hue,sat,70-(t*25));
      const op=(0.10+0.10*(1-t));
      out += `<rect x="0" y="0" width="${w}" height="${h}" fill="${col}" fill-opacity="${op.toFixed(3)}" />`;
      // stipple-ish noise overlay via many tiny rects
      const dots= Math.floor((w*h)/2200*(1-t));
      for(let d=0; d<dots; d++){
        const x=(r()*w)|0, y=(r()*h)|0;
        const a=(0.05+0.10*r())*(1-t);
        out += `<rect x="${x}" y="${y}" width="1" height="1" fill="rgba(255,255,255,0.65)" opacity="${a.toFixed(3)}"/>`;
      }
    }
    return svgWrap(out,w,h);
  }
  function ridgeField(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,lines=p.lines|0,hue=p.hue;
    let out='';
    for(let i=0;i<lines;i++){
      const t=i/(lines-1||1);
      const y0=(t*1.15-0.08)*h;
      let d=`M -40 ${y0.toFixed(2)}`;
      for(let x=-40;x<=w+40;x+=16){
        const y=y0 + Math.sin((x/58)+i*0.35)*10 + Math.sin((x/120)+i*0.7)*5 + (r()-0.5)*2.0;
        d+=` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue,60,75-(t*35));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.1" opacity="${(0.62-0.48*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }
  function flowMap(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,curves=p.curves|0,hue=p.hue;
    let out='';
    for(let i=0;i<curves;i++){
      const t=i/(curves-1||1);
      let x=r()*w, y=r()*h;
      let d=`M ${x.toFixed(2)} ${y.toFixed(2)}`;
      const steps=50+(r()*40)|0;
      for(let k=0;k<steps;k++){
        const a = Math.sin((x/w)*Math.PI*2*1.2 + (y/h)*Math.PI*2*0.7) + Math.sin((x/w)*Math.PI*2*0.4)*0.6;
        x += Math.cos(a)*6;
        y += Math.sin(a)*4;
        if(x<-40||x>w+40||y<-40||y>h+40) break;
        d += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue,55,75-(t*25));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.05" opacity="${(0.55-0.40*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }

  const PATTERNS = {
    mountain: {
      label: 'Mountain Layers',
      gen: mountainLayers,
      supportsAngle: false,
      defaults: {w:600,h:260,layers:6,amp:28,shift:1.4,seed:1,hue:220,sat:45,vscale:1},
      controls: [
        ['w','Width',300,900,10],['h','Height',160,480,2],['layers','Layers',1,12,1],
        ['amp','Amplitude',2,80,1],['shift','Shift',0,3,0.05],['hue','Hue',0,360,1],
        ['sat','Saturation %',0,100,1],['vscale','Vertical Scale',0.5,2.0,0.05],['seed','Seed',0,9999,1],
      ]
    },
    contour: {
      label: 'Contour Lines',
      gen: contourLines,
      supportsAngle: false,
      defaults: {w:600,h:260,lines:28,freq:58,amp1:26,amp2:18,seed:2,hue:160,sat:40,light:26},
      controls: [
        ['w','Width',300,900,10],['h','Height',160,480,2],['lines','Lines',4,120,1],
        ['freq','Frequency',10,160,1],['amp1','Amp A',0,80,1],['amp2','Amp B',0,80,1],
        ['hue','Hue',0,360,1],['sat','Saturation %',0,100,1],['light','Base Light %',0,80,1],
        ['seed','Seed',0,9999,1],
      ]
    },
    rings: {
      label: 'Polar Rings',
      gen: polarRings,
      supportsAngle: false,
      defaults: {w:420,h:420,r0:60,rings:14,segments:90,seed:3,hue:100},
      controls: [
        ['w','Width',300,900,10],['h','Height',300,900,10],['r0','Base Radius',10,200,1],
        ['rings','Rings',3,40,1],['segments','Segments',24,240,1],['hue','Hue',0,360,1],
        ['seed','Seed',0,9999,1],
      ]
    },
    dunes: {
      label: 'Dune Bands',
      gen: duneBands,
      supportsAngle: true,
      defaults: {w:600,h:260,bands:16,seed:4,hue:35,sat:60,angle:20,mode:'lean'},
      controls: [
        ['w','Width',300,900,10],['h','Height',160,480,2],['bands','Bands',3,60,1],
        ['hue','Hue',0,360,1],['sat','Saturation %',0,100,1],['seed','Seed',0,9999,1],
      ]
    },
    lowpoly: {
      label: 'Low-Poly Grid',
      gen: lowPoly,
      supportsAngle: false,
      defaults: {w:600,h:260,cols:28,rows:14,size:24,seed:5,hue:200},
      controls: [
        ['w','Width',300,900,10],['h','Height',160,480,2],['cols','Cols',6,80,1],['rows','Rows',4,60,1],['size','Cell Size',8,36,1],
        ['hue','Hue',0,360,1],['seed','Seed',0,9999,1],
      ]
    },
    lnoise: {
      label: 'Layered Noise',
      gen: layeredNoise,
      supportsAngle: false,
      defaults: {w:600,h:260,layers:5,seed:6,hue:180,sat:40},
      controls: [
        ['w','Width',300,900,10],['h','Height',160,480,2],['layers','Layers',1,16,1],
        ['hue','Hue',0,360,1],['sat','Saturation %',0,100,1],['seed','Seed',0,9999,1],
      ]
    },
    ridge: {
      label: 'Terrain Ridge Field',
      gen: ridgeField,
      supportsAngle: true,
      defaults: {w:600,h:260,lines:96,seed:7,hue:200,angle:25,mode:'lean'},
      controls: [
        ['w','Width',300,900,10],['h','Height',160,480,2],['lines','Lines',20,200,1],
        ['hue','Hue',0,360,1],['seed','Seed',0,9999,1],
      ]
    },
    flow: {
      label: 'Organic Flow Map',
      gen: flowMap,
      supportsAngle: true,
      defaults: {w:600,h:260,curves:28,seed:8,hue:190,angle:30,mode:'lean'},
      controls: [
        ['w','Width',300,900,10],['h','Height',160,480,2],['curves','Curves',6,120,1],
        ['hue','Hue',0,360,1],['seed','Seed',0,9999,1],
      ]
    },
  };
  /* eslint-enable */
  // END imported code
  return PATTERNS;
})();

/* ---- from terrain-pattern-generator.html (trimmed before DOM wiring) ---- */
