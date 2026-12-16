const J=['SD','SMP','SMA','SMK','Perguruan Tinggi','Total'],C=['#eff3ff','#bdd7e7','#6baed6','#2171b5'],N=['Rendah','Sedang','Tinggi','Sangat Tinggi'];
const R=[[[13,17],[18,22],[23,27],[28,32]],[[3,5],[6,8],[9,11],[12,14]],[[0,1],[2,2],[3,3],[4,4]],[[0,1],[2,3],[4,5],[6,7]],[[0,0],[1,1],[2,2],[3,3]],[[19,27],[28,36],[37,45],[46,54]]];
const $=s=>document.querySelector(s);let k=0,map,layer,leg,by={};
function box(pos,html){const c=L.control({position:pos});c.onAdd=()=>{const d=L.DomUtil.create('div','box');d.innerHTML=html;L.DomEvent.disableClickPropagation(d);L.DomEvent.disableScrollPropagation(d);return d};return c.addTo(map).getContainer()}
function init(){map=L.map('m',{scrollWheelZoom:false});L.tileLayer(location.protocol.startsWith('http')?'https://tile.openstreetmap.org/{z}/{x}/{y}.png':'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',{maxZoom:18,attribution:location.protocol.startsWith('http')?'© OpenStreetMap contributors':'Tiles © Esri'}).addTo(map);
const s=box('topleft','<input type="search" list="kl" placeholder="Cari kecamatan..."><datalist id="kl">'+G.features.map(f=>`<option>${f.properties.n}</option>`).join('')+'</datalist>');
s.firstChild.onchange=e=>{const y=by[e.target.value.toLowerCase()];if(y){map.fitBounds(y.getBounds());y.openPopup()}};
const r=box('topright',J.map((j,i)=>`<label><input type="radio" name="l" value="${i}" ${i?'':'checked'}> ${j}</label><br>`).join(''));r.onchange=e=>draw(+e.target.value);
leg=box('bottomright','');draw(0)}
const cls=v=>R[k].findIndex(r=>v<=r[1]),rg=r=>r[0]==r[1]?r[0]:r.join('–');
function draw(i){k=i;if(layer)layer.remove();layer=L.geoJSON(G,{style:f=>({fillColor:C[cls(f.properties.v[k])],fillOpacity:.85,color:'#333',weight:1}),onEachFeature:(f,y)=>{const p=f.properties;by[p.n.toLowerCase()]=y;
y.bindTooltip(p.n,{permanent:true,direction:'center',className:'nm'});y.bindPopup(`<b>Kec. ${p.n}</b><br>`+J.map((j,a)=>`${j}: ${p.v[a]}`).join('<br>')+`<br><b>${N[cls(p.v[k])]}</b> (${J[k]})`)}}).addTo(map);if(!map._loaded)map.fitBounds(layer.getBounds());
leg.innerHTML=`<b>Jumlah ${J[k]}</b><br>`+R[k].map((r,j)=>`<i style="background:${C[j]}"></i>${N[j]}: ${rg(r)}<br>`).join('')}
const P=G.features.map(f=>f.properties).sort((a,b)=>b.v[5]-a.v[5]);
$('#g').innerHTML=P.map(p=>`<div class="bar"><span>${p.n}</span><em style="width:${p.v[5]*1.1}%"></em>${p.v[5]}</div>`).join('');
$('#t').innerHTML='<tr><th>Kecamatan</th>'+J.map(j=>`<th>${j}</th>`).join('')+'</tr>'+P.map(p=>`<tr><td>${p.n}</td>${p.v.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('');
init();map.fitBounds(layer.getBounds(),{padding:[4,4]});
G.features.map(f=>f.properties.n).sort().forEach(n=>$('#pilih').add(new Option(n)));
$('#cari').onsubmit=e=>{e.preventDefault();$('#peta').scrollIntoView();const y=by[$('#pilih').value.toLowerCase()];if(y){map.fitBounds(y.getBounds(),{maxZoom:12});y.openPopup()}};
const X=P.map(p=>p.v[0]),Y=P.map(p=>p.v[1]),mean=a=>a.reduce((s,v)=>s+v,0)/a.length,mx=mean(X),my=mean(Y);
const r=X.reduce((s,x,i)=>s+(x-mx)*(Y[i]-my),0)/Math.sqrt(X.reduce((s,x)=>s+(x-mx)**2,0)*Y.reduce((s,y)=>s+(y-my)**2,0));
$('#r').textContent=r.toFixed(2);$('#r2').textContent=`R² = ${(r*r).toFixed(2)}`;
$('#sc').innerHTML='<path d="M30 10V210H350" fill="none" stroke="#999"/><text x="190" y="235">SD (0–32)</text><text x="4" y="10">SMP</text>'+X.map((x,i)=>`<circle cx="${30+x*10}" cy="${210-Y[i]*14}" r="5" fill="#6D28D9"><title>${P[i].n}: ${x} SD, ${Y[i]} SMP</title></circle>`).join('');
const V=i=>P.map(p=>p.v[i]),pr=(a,b)=>{const ma=mean(a),mb=mean(b);return a.reduce((s,x,i)=>s+(x-ma)*(b[i]-mb),0)/Math.sqrt(a.reduce((s,x)=>s+(x-ma)**2,0)*b.reduce((s,y)=>s+(y-mb)**2,0))},K=['SD','SMP','SMA','SMK','PT'];
$('#kor').innerHTML='<tr><th></th>'+K.map(n=>`<th>${n}</th>`).join('')+'</tr>'+K.map((n,i)=>`<tr><th>${n}</th>`+K.map((_,j)=>`<td>${pr(V(i),V(j)).toFixed(2)}</td>`).join('')+'</tr>').join('');
const hd=$('header'),hb=$('#hb'),tutup=o=>{hd.classList.toggle('open',o);hb.setAttribute('aria-expanded',o)};
hb.onclick=()=>tutup(!hd.classList.contains('open'));hd.querySelectorAll('a').forEach(a=>a.onclick=()=>tutup(false));
