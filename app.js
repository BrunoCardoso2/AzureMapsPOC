const key = 'Sua_Key';
let map, ds, routeLayer;

function initMap() {
  map = new atlas.Map('map', { center:[-49.0661,-26.9187], zoom:12, authOptions:{authType:'subscriptionKey',subscriptionKey:key} });
  map.events.add('ready', () => {
    ds = new atlas.source.DataSource(); map.sources.add(ds);
    map.layers.add(new atlas.layer.SymbolLayer(ds,null,{iconOptions:{image:'pin-round'}}));
    routeLayer = new atlas.layer.LineLayer(ds,null,{strokeColor:'#0078D4',strokeWidth:4}); map.layers.add(routeLayer);
    map.setTraffic({flow:true, incidents:true});
  });
}

async function geocode(q){
  const res = await fetch(`https://atlas.microsoft.com/search/fuzzy/json?api-version=1.0&subscription-key=${key}&query=${encodeURIComponent(q)}&countrySet=BR&limit=1`);
  const pos = (await res.json()).results?.[0]?.position;
  if(!pos) throw new Error(`Endereço não encontrado: ${q}`);
  return [pos.lon,pos.lat];
}

async function route(f,t){
  const pts = (await (await fetch(`https://atlas.microsoft.com/route/directions/json?api-version=1.0&subscription-key=${key}&query=${f[1]},${f[0]}:${t[1]},${t[0]}&traffic=true&travelMode=car`)).json())
               .routes?.[0]?.legs?.[0]?.points;
  if(!pts?.length) throw new Error('Nenhum ponto de rota retornado.');
  return pts.map(p=>[p.longitude,p.latitude]);
}

document.addEventListener('DOMContentLoaded',()=>{
  initMap();

  document.getElementById('btnRota').addEventListener('click',async()=>{
    try{
      const o = document.getElementById('origem').value.trim(), d = document.getElementById('destino').value.trim();
      if(!o||!d) return alert('Informe origem e destino.');
      const f = await geocode(o), t = await geocode(d);
      ds.clear(); ds.add(new atlas.data.Point(f)); ds.add(new atlas.data.Point(t));
      ds.add(new atlas.data.Feature(new atlas.data.LineString(await route(f,t))));
      map.setCamera({bounds:atlas.data.BoundingBox.fromPositions([f,t]), padding:60});
    }catch(e){ alert(e.message); console.error(e); }
  });
});
