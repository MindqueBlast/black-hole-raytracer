const fs=require('fs');
const dir='docs/research-results/';
const img=(name,x,y,w,h)=>'<image href="'+name+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>';
const line=(x1,y1,x2,y2)=>'<path d="M'+x1+' '+y1+' L'+x2+' '+y2+'" fill="none" stroke="#f8fafc" stroke-width="2.5" marker-end="url(#arrow)"/>';
const label=(x,y,w,t)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="38" rx="4" fill="#101827" fill-opacity=".92" stroke="#aeb8c5"/><text x="'+(x+10)+'" y="'+(y+25)+'" fill="#fff" font-size="19">'+t+'</text>';
const header='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"';
const arrow='<defs><marker id="arrow" markerWidth="9" markerHeight="9" refX="7" refY="3" orient="auto"><path d="M0 0 L7 3 L0 6Z" fill="#f8fafc"/></marker></defs>';
let f1=header+' viewBox="0 0 1381 905" width="1381" height="905" font-family="Arial,sans-serif">'+arrow+'<rect width="1381" height="905" fill="white"/><text x="24" y="31" font-size="25" font-weight="bold">Figure 1. Inclined Schwarzschild ray-traced scene</text>'+img('F1-render.png',0,48,1381,799);
f1+=line(230,330,560,340)+label(20,310,215,'Dark capture shadow');
f1+=line(520,105,685,143)+label(290,85,235,'Narrow lensed emission');
f1+=line(1108,580,1175,514)+label(915,580,285,'Doppler-brightened disk');
f1+=line(257,712,364,668)+label(20,693,245,'Dimmer disk emission');
f1+='<text x="24" y="878" font-size="18" fill="#273447">32° inclination above disk plane; camera 9 rₛ; disk 3–7.5 rₛ; 1,381 × 799 px. Display exposure only; not calibrated photometry.</text></svg>';
fs.writeFileSync(dir+'F1-annotated.svg',f1);
let f4=header+' viewBox="0 0 1440 610" width="1440" height="610" font-family="Arial,sans-serif"><defs><linearGradient id="drift"><stop offset="0" stop-color="#050a26"/><stop offset=".5" stop-color="#148ca8"/><stop offset="1" stop-color="#fffaA6"/></linearGradient></defs><rect width="1440" height="610" fill="white"/><text x="24" y="36" font-size="26" font-weight="bold" fill="#152234">Figure 4. Maximum sampled invariant drift across camera rays</text><text x="24" y="76" font-size="20">(a) Absolute energy drift |ΔC|</text><text x="731" y="76" font-size="20">(b) Relative angular-momentum drift |Δh|/h₀</text>'+img('F4-energy.png',24,91,685,396)+img('F4-angular-momentum.png',731,91,685,396)+'<rect x="384" y="505" width="672" height="15" fill="url(#drift)"/>';
for(const [i,t] of ['10⁻¹²','10⁻⁹','10⁻⁶','10⁻³','10⁰'].entries()){let x=384+i*168;f4+='<path d="M'+x+' 520v8" stroke="#273447"/><text x="'+x+'" y="550" text-anchor="middle" font-size="17">'+t+'</text>';}
f4+='<text x="720" y="577" text-anchor="middle" font-size="18">Logarithmic drift (clipped to [10⁻¹², 1]); same camera, disk excluded; exhausted rays included.</text></svg>';
fs.writeFileSync(dir+'F4-conservation.svg',f4);
