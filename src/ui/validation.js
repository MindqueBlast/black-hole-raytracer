import * as THREE from 'three';
import { integrate, impactParameters, vec3 } from '../physics/geodesic.js';
import { DEFAULT_MAX_STEPS } from '../physics/constants.js';

const el=id=>document.getElementById(id);
const fmt=x=>typeof x==='number' ? (Number.isInteger(x)&&Math.abs(x)<1e5?String(x):x.toPrecision(8)) : String(x??'-');
const csvCell=x=>'"'+String(x??'').replaceAll('"','""')+'"';
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export function chart(result) {
  const {test,rows,summary}=result;
  let series=[], xlabel='',ylabel='',logx=false,logy=false,reference=null;
  if(test==='T2'){
    xlabel='b / M';ylabel='Deflection (rad)';logx=logy=true;
    series=[{label:'Measured alpha',points:[...result.strongRows,...rows].map(r=>[r.bOverM,r.alpha])},{label:'4M/b',points:[...result.strongRows,...rows].map(r=>[r.bOverM,r.leading])}];
  } else if(test==='T3'){
    xlabel='b / rₛ';ylabel='Outcome (0 capture, 1 escape)';
    series=[{label:'Bisection samples',points:rows.map(r=>[r.b,r.status==='escaped'?1:0])}];reference=summary.exact;
  } else if(test==='T5'){
    xlabel='ε (step scale)';ylabel='Absolute angular error (rad)';logx=logy=true;
    series=[{label:'Measured error',points:rows.map(r=>[r.eps,r.error])},{label:'Slope 4',points:rows.map(r=>[r.eps,rows[0].error*(r.eps/rows[0].eps)**4])}];
  } else return '';
  return svgChart({series,xlabel,ylabel,logx,logy,reference});
}
export function svgChart({series,xlabel,ylabel,logx=false,logy=false,reference=null}) {
  const tx=x=>logx?Math.log10(x):x,ty=y=>logy?Math.log10(y):y;
  const all=series.flatMap(s=>s.points).filter(([x,y])=>Number.isFinite(tx(x))&&Number.isFinite(ty(y)));
  if(!all.length)return '';
  const xs=all.map(p=>tx(p[0])),ys=all.map(p=>ty(p[1]));
  let xmin=Math.min(...xs,reference===null?Infinity:tx(reference)),xmax=Math.max(...xs,reference===null?-Infinity:tx(reference)),
      ymin=Math.min(...ys),ymax=Math.max(...ys);
  if(xmax===xmin)xmax++;if(ymax===ymin)ymax++;
  const X=x=>76+(tx(x)-xmin)/(xmax-xmin)*296,Y=y=>205-(ty(y)-ymin)/(ymax-ymin)*150;
  const colors=['#007b89','#d4781c','#7b58ad'];
  let body='<rect width="420" height="266" fill="white"/><path d="M76 55V205H372" stroke="#273447" fill="none"/>';
  for(let i=0;i<=4;i++){
    const a=xmin+(xmax-xmin)*i/4,b=ymin+(ymax-ymin)*i/4, x=76+296*i/4,y=205-150*i/4;
    body += '<path d="M'+x+' 205V55 M76 '+y+'H372" stroke="#dce1e8" stroke-width=".7"/><text x="'+x+'" y="221" text-anchor="middle">'+(logx?10**a:a).toPrecision(3)+'</text><text x="69" y="'+(y+4)+'" text-anchor="end">'+(logy?10**b:b).toPrecision(3)+'</text>';
  }
  series.forEach((s,i)=>{
    const points=s.points.filter(([x,y])=>Number.isFinite(tx(x))&&Number.isFinite(ty(y))).sort((a,b)=>a[0]-b[0]);
    if(reference===null) body+='<polyline points="'+points.map(([x,y])=>X(x)+','+Y(y)).join(' ')+'" stroke="'+colors[i]+'" stroke-width="1.5" fill="none"/>';
    for(const [x,y] of points)body+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="2.4" fill="'+colors[i]+'"/>';
    body+='<text x="76" y="'+(15+i*16)+'" fill="'+colors[i]+'">'+escape(s.label)+'</text>';
  });
  if(reference!==null)body+='<path d="M'+X(reference)+' 55V205" stroke="#c14444" stroke-dasharray="4 3"/><text x="190" y="31" fill="#c14444">Exact critical b</text>';
  body+='<text x="224" y="250" text-anchor="middle">'+escape(xlabel)+'</text><text transform="translate(13 130) rotate(-90)" text-anchor="middle">'+escape(ylabel)+'</text>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 266" font-family="Arial,sans-serif" font-size="10" fill="#253348" role="img" aria-label="'+escape(ylabel)+' versus '+escape(xlabel)+'">'+body+'</svg>';
}

function gpuProbe({renderer,scene,camera,uniforms,markDirty}) {
  const target=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false});
  const saved=Object.fromEntries(['uDiagnostic','uMass','uEscapeRadius','uHorizonEnabled'].map(k=>[k,uniforms[k].value]));
  const previous=renderer.getRenderTarget();
  const rows=[], mass=.5,D=8,escapeRadius=16;
  const offsets=[-.5,-.2,-.05,-.01,-.001,0,.001,.01,.05,.2,.5,1,2,4];
  const exact=3*Math.sqrt(3)*mass;
  try{
    uniforms.uDiagnostic.value=3;uniforms.uMass.value=mass;uniforms.uEscapeRadius.value=escapeRadius;uniforms.uHorizonEnabled.value=true;
    renderer.setRenderTarget(target);
    for(const offset of offsets){
      const b=exact+offset, x=-D, y=b, r=Math.hypot(x,y), h=-b,
        radial=-Math.sqrt(1-b*b/r**2+2*mass*b*b/r**3),
        p=vec3(Math.fround(x),Math.fround(y),0),
        v=vec3(Math.fround((radial*x-h*y/r)/r),Math.fround((radial*y+h*x/r)/r),0);
      uniforms.uProbePosition.value.set(p.x,p.y,0);uniforms.uProbeVelocity.value.set(v.x,v.y,0);
      renderer.render(scene,camera);
      const px=new Uint8Array(4);renderer.readRenderTargetPixels(target,0,0,1,1,px);
      const gpuOutcome=['active','captured','escaped','exhausted'][px[2]]??'invalid';
      if(gpuOutcome==='active'||gpuOutcome==='invalid')throw new Error('GPU probe returned invalid outcome; check shader compilation.');
      const angle=(px[0]*256+px[1])/65535*2*Math.PI-Math.PI;
      const cpu=integrate({position:p,velocity:v,mass,escapeRadius,maxSteps:DEFAULT_MAX_STEPS});
      const fine=integrate({position:p,velocity:v,mass,escapeRadius,maxSteps:40000,fixedDt:.0025});
      const cpuAngle=Math.atan2(cpu.velocity.y,cpu.velocity.x),fineAngle=Math.atan2(fine.velocity.y,fine.velocity.x);
      const diff=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
      rows.push({b:impactParameters(p,v,mass).b,offset,gpuOutcome,cpuOutcome:cpu.outcome,referenceOutcome:fine.outcome,
        gpuAngle:gpuOutcome==='escaped'?angle:null,cpuAngle:cpu.outcome==='escaped'?cpuAngle:null,
        referenceAngle:fine.outcome==='escaped'?fineAngle:null,
        sameStepAngleError:gpuOutcome==='escaped'&&cpu.outcome==='escaped'?diff(angle,cpuAngle):null,
        referenceAngleError:gpuOutcome==='escaped'&&fine.outcome==='escaped'?diff(angle,fineAngle):null,
        gpuEnergyDriftEstimate:10**(px[3]/255*12-12),cpuSteps:cpu.steps,referenceSteps:fine.steps});
    }
  }finally{
    for(const [k,v] of Object.entries(saved))uniforms[k].value=v;
    renderer.setRenderTarget(previous);target.dispose();markDirty();
  }
  return {test:'P2.7',params:{mass,D,escapeRadius,maxSteps:DEFAULT_MAX_STEPS,referenceFixedDt:.0025,referenceMaxSteps:40000,angleQuantizationRad:2*Math.PI/65535,energyLog10Quantization:12/255,offsets},
    rows,summary:{sameStepOutcomeMismatches:rows.filter(r=>r.gpuOutcome!==r.cpuOutcome).length,
      referenceOutcomeMismatches:rows.filter(r=>r.gpuOutcome!==r.referenceOutcome).length,
      maxEscapedAngleError:Math.max(0,...rows.map(r=>r.referenceAngleError??0))}};
}
export function initValidation(ctx){
  const {createProbe,downloadBlob}=ctx;
  let precisionInfo=null;
  let gpuTimer=null;
  function reportPrecision(renderer) {
    const gl=renderer.getContext(), precision=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT);
    precisionInfo={precisionBits:precision?.precision??0,rangeMin:precision?.rangeMin,rangeMax:precision?.rangeMax};
    el('precision-report').textContent='Fragment highp: '+precisionInfo.precisionBits+' fractional bits; Float32 unit roundoff \u2248 6 \u00d7 10\u207b\u2078 (spacing \u2248 1.2 \u00d7 10\u207b\u2077).';
  }
  el('precision-report').textContent='Fragment precision is measured when you run the GPU probe.';
  const summaryLabels={maxDeviation:'Max deviation',expected:'Expected',fittedExponent:'Fitted exponent',lastPairExponent:'Last pair exponent',expectedExponent:'Expected exponent',extrapolatedCoefficient:'Extrapolated coefficient',expectedCoefficient:'Expected coefficient',relativeError:'Relative error',bracketWidth:'Bracket width',completed:'Bisections',bc:'Critical b',exact:'Analytic b',reference:'Reference',order:'Measured order',sameStepOutcomeMismatches:'Same-step disagreements',referenceOutcomeMismatches:'Reference disagreements',maxEscapedAngleError:'Max escape angle error (rad)'};
  const results=new Map(), buttons=[...document.querySelectorAll('[data-test]'),el('run-all-tests'),el('run-crosscheck')];
  let worker=null, queue=[];
  const status=el('validation-status'), progress=el('validation-progress');
  const busy=value=>{buttons.forEach(b=>b.disabled=value);el('cancel-validation').disabled=!value;el('validation-panel').setAttribute('aria-busy',String(value));};
  function renderResult(value){
    results.set(value.test,value);
    const root=el('validation-results');root.replaceChildren();
    for(const r of results.values()){
      const wrap=document.createElement('details');wrap.open=true;if(r.test===value.test)wrap.classList.add('new-result');
      const heading=document.createElement('summary');heading.textContent=r.test+' results';wrap.append(heading);
      const data=document.createElement('p');data.textContent=Object.entries(r.summary).map(([k,v])=>(summaryLabels[k]??k)+': '+fmt(v)).join(' · ');wrap.append(data);
      const graph=chart(r);
      const graphs=graph?[graph]:[];
      if(r.test==='T2') graphs.push(svgChart({series:[{label:'Residual',points:r.rows.map(x=>[x.bOverM,x.residual])}],xlabel:'b / M',ylabel:'\u03b1 - 4M/b (rad)',logx:true,logy:true}));
      for(let i=0;i<graphs.length;i++){
        const div=document.createElement('div');div.className='validation-chart';div.innerHTML=graphs[i];wrap.append(div);
        const btn=document.createElement('button');btn.className='btn btn-secondary';btn.textContent='Export plot SVG';btn.onclick=()=>downloadBlob(r.test+'-plot-'+(i+1)+'.svg',new Blob([graphs[i]],{type:'image/svg+xml'}));wrap.append(btn);
      }
      const table=document.createElement('div');table.className='validation-table';
      const keys=[...new Set(r.rows.flatMap(Object.keys))];
      table.innerHTML='<table><thead><tr>'+keys.map(k=>'<th>'+escape(k)+'</th>').join('')+'</tr></thead><tbody>'+r.rows.map(row=>'<tr>'+keys.map(k=>'<td>'+escape(fmt(row[k]))+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
      wrap.append(table);root.append(wrap);
    }
    el('validation-json').disabled=false;el('validation-csv').disabled=false;
  }
  function finish(message){clearTimeout(gpuTimer);gpuTimer=null;worker?.terminate();worker=null;queue=[];busy(false);status.textContent=message;}
  function next(){
    if(!queue.length){finish('Tests finished. Download the results as JSON or CSV.');return;}
    const test=queue.shift();status.textContent='Running '+({straightness:'straightness',deflection:'deflection',captureThreshold:'capture threshold',convergence:'convergence'}[test]??test)+'.';progress.value=0;
    worker=new Worker(new URL('../validation-worker.js',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>{
      if(data.type==='progress')progress.value=data.frac;
      if(data.type==='error')finish(data.message);
      if(data.type==='result'){renderResult(data.value);worker.terminate();worker=null;progress.value=1;next();}
    };
    worker.onerror=e=>finish(e.message);worker.postMessage({test,params:{}});
  }
  function start(tests){busy(true);queue=[...tests];next();}
  buttons.filter(b=>b.dataset.test).forEach(b=>b.onclick=()=>start([b.dataset.test]));
  el('run-all-tests').onclick=()=>start(['straightness','deflection','captureThreshold','convergence']);
  el('cancel-validation').onclick=()=>finish('Cancelled. Finished results are still available.');
  el('run-crosscheck').onclick=()=>{
    busy(true);status.textContent='Comparing GPU rays with the CPU reference.';
    const request=setTimeout(async ()=>{
      try {
        const probe=await createProbe();
        if (gpuTimer!==request) return;
        reportPrecision(probe.renderer);
        renderResult(gpuProbe(probe));
        finish('GPU probe complete.');
      } catch (error) {
        if (gpuTimer===request) finish('GPU probe unavailable: '+error.message);
      }
    },30);
    gpuTimer=request;
  };
  el('validation-json').onclick=()=>downloadBlob('black-hole-validation.json',new Blob([JSON.stringify({precision:precisionInfo,results:[...results.values()]},null,2)],{type:'application/json'}));
  el('validation-csv').onclick=()=>{
    const lines=['test,parameters,measurement,value'];
    for(const r of results.values()){
      for(const [k,v] of Object.entries(r.summary))lines.push([r.test,JSON.stringify(r.params),'summary.'+k,v].map(csvCell).join(','));
      for(const [group,items] of [['row',r.rows],['strongRow',r.strongRows??[]]])items.forEach((row,i)=>Object.entries(row).forEach(([k,v])=>lines.push([r.test,JSON.stringify(r.params),group+'.'+i+'.'+k,v].map(csvCell).join(','))));
    }
    downloadBlob('black-hole-validation.csv',new Blob([lines.join('\n')],{type:'text/csv'}));
  };
}
