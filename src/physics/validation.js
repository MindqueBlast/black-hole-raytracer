/** Float64 scientific reference in units r_s = 1 by default.
 * Incoming data enforce h=-b and asymptotic speed 1 at finite radius.
 * Tail integral restores the angle from each actual endpoint to infinity.
 */
export function traceRay({ b, M = 0.5, eps = 0.005, D = 10000,
  capStep = Math.max(1, b / 2), rCapture = 2 * M, maxSteps = 5_000_000, onPoint } = {}) {
  if (![b,M,eps,D,capStep,rCapture,maxSteps].every(Number.isFinite) ||
      b <= 0 || M < 0 || eps <= 0 || D <= b || capStep <= 0 || rCapture < 0 || maxSteps < 1)
    throw new RangeError('Invalid reference ray parameters');
  let x = -D, y = b, r = Math.hypot(x,y);
  const h = -b, h2 = b*b, coeff = -3*M*h2;
  const radial = -Math.sqrt(1 - h2/(r*r) + 2*M*h2/(r*r*r));
  let vx = M === 0 ? 1 : (radial*x - h*y/r)/r;
  let vy = M === 0 ? 0 : (radial*y + h*x/r)/r;
  const C0 = (vx*vx + vy*vy)/2 - M*h2/r**3;
  const h0 = x*vy-y*vx;
  const initialR = r;
  let sweep = 0, hDrift = 0, cDrift = 0, transverse = 0, steps = 0;
  // Integral b du / sqrt(1 - b²u² + 2Mb²u³), Simpson on [0,1/r].
  const tail = (R) => {
    const z = b/R;
    const f = t => 1/Math.sqrt(1-z*z*t*t+2*M/R*z*z*t*t*t);
    let sum = f(0)+f(1);
    for(let i=1;i<32;i++) sum += (i%2 ? 4 : 2)*f(i/32);
    return z*sum/96;
  };
  let status = 'exhausted';
  onPoint?.(x, y, r);
  for (;steps<maxSteps;) {
    if (r <= rCapture) { status='captured'; break; }
    if (r >= initialR && x*vx+y*vy>0) { status='escaped'; break; }
    const dt = Math.min(eps*Math.max(1,(r/3)**1.5), capStep);
    const q = coeff/(r*r*r*r*r), ax=q*x, ay=q*y;
    const x2=x+dt/2*vx, y2=y+dt/2*vy, vx2=vx+dt/2*ax, vy2=vy+dt/2*ay;
    const r2=Math.hypot(x2,y2), q2=coeff/r2**5, ax2=q2*x2, ay2=q2*y2;
    const x3=x+dt/2*vx2, y3=y+dt/2*vy2, vx3=vx+dt/2*ax2, vy3=vy+dt/2*ay2;
    const r3=Math.hypot(x3,y3), q3=coeff/r3**5, ax3=q3*x3, ay3=q3*y3;
    const x4=x+dt*vx3, y4=y+dt*vy3, vx4=vx+dt*ax3, vy4=vy+dt*ay3;
    const r4=Math.hypot(x4,y4), q4=coeff/r4**5;
    const xn=x+dt/6*(vx+2*vx2+2*vx3+vx4), yn=y+dt/6*(vy+2*vy2+2*vy3+vy4);
    vx+=dt/6*(ax+2*ax2+2*ax3+q4*x4); vy+=dt/6*(ay+2*ay2+2*ay3+q4*y4);
    sweep += Math.atan2(x*yn-y*xn,x*xn+y*yn);
    x=xn; y=yn; r=Math.hypot(x,y); steps++;
    if(!Number.isFinite(r+vx+vy)) { status='invalid'; break; }
    onPoint?.(x, y, r);
    hDrift=Math.max(hDrift, Math.abs((x*vy-y*vx-h0)/h0));
    cDrift=Math.max(cDrift, Math.abs((vx*vx+vy*vy)/2-M*h2/r**3-C0));
    transverse=Math.max(transverse,Math.abs(y-b));
  }
  return {status, alpha:status==='escaped' ? Math.abs(sweep)-Math.PI+tail(initialR)+tail(r) : null,
    hDrift,cDrift,transverse,steps,sweep,finalRadius:r,
    params:{b,M,eps,D,capStep,rCapture,maxSteps}};
}

const requireEscape = result => {
  if(result.status!=='escaped') throw new Error('Expected escape, got '+result.status);
  return result.alpha;
};
const slope = (x,y) => {
  const a=x.map(Math.log), b=y.map(Math.log), am=a.reduce((s,v)=>s+v,0)/a.length,
    bm=b.reduce((s,v)=>s+v,0)/b.length;
  return a.reduce((s,v,i)=>s+(v-am)*(b[i]-bm),0)/a.reduce((s,v)=>s+(v-am)**2,0);
};

export function straightness({bs=[3,10,40,160],eps=.005,D=10000}={}, progress=()=>{}) {
  const rows=bs.map((b,i)=>{const r=traceRay({b,M:0,eps,D});progress((i+1)/bs.length);return {b,transverse:r.transverse,steps:r.steps,cap:r.params.capStep};});
  return {test:'T1',params:{bs,eps,D,M:0,capRule:'max(1,b/2)',maxSteps:5000000},rows,summary:{maxDeviation:Math.max(...rows.map(r=>r.transverse)),expected:0}};
}
export function deflection({ratios=[40,80,160,320,640],eps=.005,D=10000,M=.5}={},progress=()=>{}) {
  const rows=ratios.map((ratio,i)=>{
    const b=ratio*M, r=traceRay({b,M,eps,D}), alpha=requireEscape(r), leading=4*M/b,
      residual=alpha-leading;
    progress((i+1)/ratios.length);
    return {b,bOverM:ratio,alpha,leading,residual,coefficient:residual*ratio**2,
      hDrift:r.hDrift,cDrift:r.cDrift,steps:r.steps,cap:r.params.capStep};
  });
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    b.pairExponent=-Math.log(b.residual/a.residual)/Math.log(b.b/a.b);
    b.extrapolatedCoefficient=(b.coefficient*b.b-a.coefficient*a.b)/(b.b-a.b);
  }
  const strongRatios=[5.21,5.25,5.4,5.7,6,8,12,20];
  const strongRows=strongRatios.map(bOverM=>{
    const b=bOverM*M,r=traceRay({b,M,eps,D});
    return {b,bOverM,alpha:requireEscape(r),leading:4*M/b,steps:r.steps,cap:r.params.capStep};
  });
  return {test:'T2',params:{ratios,strongRatios,eps,D,M,capRule:'max(1,b/2)',maxSteps:5000000},rows,strongRows,summary:{
    fittedExponent:-slope(rows.map(r=>r.b),rows.map(r=>r.residual)),
    lastPairExponent:rows.at(-1).pairExponent,expectedExponent:2,
    extrapolatedCoefficient:rows.at(-1).extrapolatedCoefficient,expectedCoefficient:15*Math.PI/4}};
}

export function captureThreshold({lo=2,hi=3.5,iters=60,eps=.0003,D=100000,M=.5}={},progress=()=>{}) {
  const rows=[];
  function classify(b) {
    const r=traceRay({b,M,eps,D});
    if(!['captured','escaped'].includes(r.status)) throw new Error('Unclassified ray at b='+b+': '+r.status);
    rows.push({b,status:r.status,steps:r.steps,hDrift:r.hDrift,cDrift:r.cDrift,cap:r.params.capStep});
    return r.status;
  }
  if(classify(lo)!=='captured'||classify(hi)!=='escaped') throw new Error('Invalid capture bracket');
  let completed=0;
  for(let i=0;i<iters;i++){
    const mid=lo+(hi-lo)/2;
    if(mid===lo||mid===hi) break;
    if(classify(mid)==='captured') lo=mid; else hi=mid;
    completed++;progress(completed/iters);
  }
  const bc=(hi+lo)/2,exact=3*Math.sqrt(3)*M;
  progress(1);
  return {test:'T3',params:{lo:rows[0].b,hi:rows[1].b,iters,eps,D,M,capRule:'max(1,b/2)',maxSteps:5000000},rows,
    summary:{bc,exact,relativeError:Math.abs(bc-exact)/exact,bracketWidth:hi-lo,lo,hi,completed}};
}
export function convergence({b=4,M=.5,D=100,steps=[.08,.04,.02,.01,.005],referenceEps=.0005}={},progress=()=>{}) {
  const ref=traceRay({b,M,D,eps:referenceEps}), reference=requireEscape(ref);
  const rows=steps.map((eps,i)=>{
    const r=traceRay({b,M,D,eps}),alpha=requireEscape(r);
    progress((i+1)/steps.length);
    return {eps,alpha,error:Math.abs(alpha-reference),steps:r.steps,cap:r.params.capStep,hDrift:r.hDrift,cDrift:r.cDrift};
  });
  for(let i=1;i<rows.length;i++) rows[i].pairOrder=Math.log(rows[i-1].error/rows[i].error)/Math.log(rows[i-1].eps/rows[i].eps);
  return {test:'T5',params:{b,M,D,steps,referenceEps,capRule:'max(1,b/2)',maxSteps:5000000},rows,summary:{reference,order:slope(rows.map(r=>r.eps),rows.map(r=>r.error)),expected:4}};
}
export const validationTests={straightness,deflection,captureThreshold,convergence};
