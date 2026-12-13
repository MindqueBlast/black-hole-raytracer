import {mkdirSync,writeFileSync} from 'node:fs';
import {validationTests} from '../src/physics/validation.js';
import {chart,svgChart} from '../src/ui/validation.js';
const dir=new URL('../docs/research-results/',import.meta.url);
mkdirSync(dir,{recursive:true});
const results=Object.values(validationTests).map(f=>f());
const record={units:'r_s=1, M=0.5 except zero-force T1',precision:'IEEE-754 binary64',results};
writeFileSync(new URL('numeric-validation.json',dir),JSON.stringify(record,null,2));
const names={T2:'F3-deflection',T3:'F2-capture',T5:'F5-convergence'};
for(const r of results)if(names[r.test])writeFileSync(new URL(names[r.test]+'.svg',dir),chart(r));
const r=results.find(r=>r.test==='T2');
writeFileSync(new URL('F3-residual.svg',dir),svgChart({series:[{label:'Residual',points:r.rows.map(x=>[x.bOverM,x.residual])}],xlabel:'b / M',ylabel:'alpha - 4M/b (rad)',logx:true,logy:true}));
console.log(results.map(r=>({test:r.test,...r.summary})));

if(process.argv.includes('--refine')){
  const {captureThreshold,deflection,convergence}=validationTests;
  const refinements=[captureThreshold({eps:.00015,D:10000}),captureThreshold({eps:.0003,D:10000}),deflection({eps:.0025}),convergence({referenceEps:.00025})];
  writeFileSync(new URL('refinement-checks.json',dir),JSON.stringify(refinements,null,2));
}
