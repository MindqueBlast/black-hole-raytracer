Add-Type -AssemblyName System.Drawing
$dir = Join-Path (Get-Location) 'docs/research-results'
function Font($size,$bold=$false){ $style=if($bold){[System.Drawing.FontStyle]::Bold}else{[System.Drawing.FontStyle]::Regular}; [System.Drawing.Font]::new('Arial',$size,$style,[System.Drawing.GraphicsUnit]::Pixel) }
function Brush($hex){ [System.Drawing.SolidBrush]::new([System.Drawing.ColorTranslator]::FromHtml($hex)) }
$white=Brush '#FFFFFF'; $ink=Brush '#142334'; $box=Brush '#172331'; $pen=[System.Drawing.Pen]::new([System.Drawing.Color]::White,2.5); $pen.EndCap=[System.Drawing.Drawing2D.LineCap]::ArrowAnchor
function Label($g,$x,$y,$w,$t,$x2,$y2){$g.DrawLine($pen,$x+$w/2,$y+19,$x2,$y2);$g.FillRectangle($box,$x,$y,$w,38);$g.DrawString($t,(Font 19),$white,$x+10,$y+7)}
$bmp=[System.Drawing.Bitmap]::new(1381,905);$g=[System.Drawing.Graphics]::FromImage($bmp);$g.Clear([System.Drawing.Color]::White);$g.TextRenderingHint=[System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit;$g.SmoothingMode=[System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.DrawString('Figure 1. Inclined Schwarzschild ray-traced scene',(Font 25 $true),$ink,24,7)
$i=[System.Drawing.Image]::FromFile((Join-Path $dir 'F1-render.png'));$g.DrawImage($i,0,48,1381,799);$i.Dispose()
Label $g 20 310 215 'Dark capture shadow' 560 340
Label $g 290 85 240 'Narrow lensed emission' 685 143
Label $g 945 580 285 'Doppler-brightened disk' 1175 514
Label $g 20 693 245 'Dimmer disk emission' 364 668
$g.DrawString('32° inclination above disk plane; camera 9 rₛ; disk 3–7.5 rₛ; 1,381 × 799 px. Display exposure only; not calibrated photometry.',(Font 18),$ink,24,862)
$bmp.Save((Join-Path $dir 'F1-annotated.png'),[System.Drawing.Imaging.ImageFormat]::Png);$g.Dispose();$bmp.Dispose()
$bmp=[System.Drawing.Bitmap]::new(1440,610);$g=[System.Drawing.Graphics]::FromImage($bmp);$g.Clear([System.Drawing.Color]::White);$g.TextRenderingHint=[System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.DrawString('Figure 4. Maximum sampled invariant drift across camera rays',(Font 26 $true),$ink,24,10)
$g.DrawString('(a) Absolute energy drift |ΔC|',(Font 20),$ink,24,53)
$g.DrawString('(b) Relative angular-momentum drift |Δh|/h₀',(Font 20),$ink,731,53)
$i=[System.Drawing.Image]::FromFile((Join-Path $dir 'F4-energy.png'));$g.DrawImage($i,24,91,685,396);$i.Dispose()
$i=[System.Drawing.Image]::FromFile((Join-Path $dir 'F4-angular-momentum.png'));$g.DrawImage($i,731,91,685,396);$i.Dispose()
foreach($j in 0..671){$t=$j/671;if($t -lt .5){$a=@(5,10,38);$b=@(20,140,168);$u=$t*2}else{$a=@(20,140,168);$b=@(255,250,166);$u=2*$t-1};$c=[System.Drawing.Color]::FromArgb([int]($a[0]+($b[0]-$a[0])*$u),[int]($a[1]+($b[1]-$a[1])*$u),[int]($a[2]+($b[2]-$a[2])*$u));$q=[System.Drawing.Pen]::new($c);$g.DrawLine($q,384+$j,505,384+$j,520);$q.Dispose()}
$labels=@('10⁻¹²','10⁻⁹','10⁻⁶','10⁻³','10⁰');foreach($k in 0..4){$x=384+168*$k;$g.DrawString($labels[$k],(Font 17),$ink,$x-20,529)}
$g.DrawString('Logarithmic drift (clipped to [10⁻¹², 1]); same camera, disk excluded; exhausted rays included.',(Font 18),$ink,312,565)
$bmp.Save((Join-Path $dir 'F4-conservation.png'),[System.Drawing.Imaging.ImageFormat]::Png);$g.Dispose();$bmp.Dispose()
