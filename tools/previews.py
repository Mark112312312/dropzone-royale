# Renders the map pictures used on the voting, mode and loading screens from the real maps. Usage: python3 tools/previews.py [map ...]
import sys, os, base64; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, ROOT + '/test')
from browser import *
SHOTS = { 'classic': (-70, 44, 118, 24, 10, 6, 54, 'clear'), 'agents': (88, 46, 104, -4, 8, -6, 54, 'clear'), 'hero': (96, 44, 84, 0, 26, -20, 58, 'clear'), # map: camera x, height above ground, z, look at x, height, z, field of view, weather
 'island': (-60, 46, 130, 40, 8, 10, 52, 'clear'), 'desert': (-62, 26, 92, 34, 8, 6, 54, 'clear'), 'frost': (-40, 24, 150, 60, 24, -80, 54, 'snow'), 'city': (-46, 30, 46, 40, 16, -40, 62, 'clear'),
 'yard': (-34, 16, 36, 4, 2, -4, 56, 'clear'), 'neon': (-30, 11, 34, 6, 2, -6, 60, 'clear'), 'ruins': (-28, 12, 34, 4, 2, -4, 56, 'clear'), 'arena': (-34, 17, 34, 2, 1, -2, 58, 'clear'), 'box': (-11, 13, 12, 4, 0, -5, 72, 'clear'), 'boxice': (-11, 13, 12, 4, 0, -5, 72, 'clear'),
 'gulch': (-58, 22, 66, 0, 3, 0, 56, 'clear'), 'glacier': (-58, 22, 66, 0, 4, 0, 56, 'clear'), 'range': (-34, 34, 66, 8, 2, -20, 58, 'clear'), 'plot': (-26, 12, 40, 6, 0, -10, 58, 'clear') }
want = sys.argv[1:] or list(SHOTS); out = os.environ.get('OUT', ROOT + '/public/img'); os.makedirs(out, exist_ok=True); s = serve()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': 800, 'height': 600}); c.add_init_script("if(!localStorage.getItem('dropzone.settings'))localStorage.setItem('dropzone.settings',JSON.stringify({video:{preset:'Custom',res:'native',shadows:3,aa:true,dist:640,grass:3,glow:true},game:{tuned:true}}))")
    g = page(b, ctx=c, offline=True); ready(g, 180000); g.evaluate("()=>{X.main.stop=true}")
    for id in want:
        cx, cy, cz, tx, ty, tz, f, wx = SHOTS[id]; d = g.evaluate("""async([id,cx,cy,cz,tx,ty,tz,f,wx])=>{const m=DZ.getMap(id),w=new DZ.World(m);if(window.pv)pv.dispose();X.main.clearLobby();X.setTheme(m.sky,wx);const v=window.pv=new X.View(w,id==='neon'?'neon':'');await v.build(async()=>{});const c=X.cam,gy=Math.max(m.at(cx,cz),0),py=Math.max(m.at(tx,tz),0);c.position.set(cx,gy+cy,cz);c.fov=f;c.updateProjectionMatrix();c.lookAt(tx,py+ty,tz);c.updateMatrixWorld();X.dome.position.set(cx,0,cz);X.sun.target.position.set(tx,py,tz);X.sun.position.copy(X.SUN).normalize().multiplyScalar(130).add(X.sun.target.position);X.uT.value=20;for(let i=0;i<16;i++)v.update(.03,c.position);v.refresh(c.position,true);X.draw?X.draw():X.ren.render(X.scene,c);X.draw?X.draw():0;return X.ren.domElement.toDataURL('image/jpeg',.82)}""", [id, cx, cy, cz, tx, ty, tz, f, wx])
        open(f'{out}/map-{id}.jpg', 'wb').write(base64.b64decode(d.split(',')[1])); print(id, os.path.getsize(f'{out}/map-{id}.jpg') // 1024, 'KB', flush=True)
    b.close()
s.kill(); print('\n'.join(ERR[:12]))
