// Coordenadas en píxeles de la fachada. El eje Z positivo recorre el callejón
// hacia la playa. Las hojas giran alrededor de las dos jambas, en 3D.
const limitar = n => Math.min(1, Math.max(0, n));
const suave = n => n * n * (3 - 2 * n);
const pausa = matchMedia('(prefers-reduced-motion: reduce)');

// La línea de costa se calcula en coordenadas de la fotografía de 1536 × 1024.
// El horizonte, la arena seca, la barca y el aparejo no cambian de sitio.
function crearOrilla(playa, reducir, signal) {
    const lienzo=document.createElement('canvas');
    const ctx=lienzo.getContext('2d',{alpha:true});
    if(!ctx)return ()=>{};
    const ancho=1536, inicio=456, alto=332;
    lienzo.width=ancho; lienzo.height=alto;
    lienzo.setAttribute('aria-hidden','true');
    Object.assign(lienzo.style,{position:'absolute',top:(inicio/10.24)+'%',left:'0',width:'100%',height:(alto/10.24)+'%',pointerEvents:'none'});
    playa.append(lienzo);
    // Las salpicaduras quedan por detrás del casco y las redes.
    const barca=new Path2D('M0 802 L83 790 Q100 770 169 760 L197 755 L225 751 L251 750 L244 723 L237 708 L226 692 Q217 681 231 677 Q224 655 240 656 Q234 630 248 630 L266 632 L274 653 L352 674 L361 664 L379 664 L381 672 L439 663 L440 656 L453 655 L454 661 L617 633 L627 630 L669 629 L672 595 L687 596 L685 635 Q718 664 689 702 Q683 720 673 737 L664 755 L660 783 L688 801 Z');
    const buffer=document.createElement('canvas');
    const W=1152,H=128,Y0=610;
    buffer.width=W;buffer.height=H;
    const bx=buffer.getContext('2d'), pixels=bx.createImageData(W,H);
    const rgba=pixels.data;
    const TAU=Math.PI*2, sin=Math.sin, floor=Math.floor;
    const sat=x=>x<0?0:x>1?1:x;
    function S(a,b,x){const k=sat((x-a)/(b-a));return k*k*(3-2*k)}
    function campana(x){x*=x;return 1/(1+x*(1+.6*x))}
    let seed=273318;
    function azar(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    // Ruido periódico multiescala para la superficie y las burbujas.
    const campo=new Float32Array(512*256);
    for(let k=1;k<=32;k*=2){
        const nx=512/k,ny=256/k;
        const p=Float32Array.from({length:nx*ny},()=>azar()-.5);
        for(let v=0;v<256;v++){
            const l=floor(v/k),r=(l+1)%ny,f=S(0,1,v/k-l);
            for(let u=0;u<512;u++){
                const i=floor(u/k),j=(i+1)%nx,g=S(0,1,u/k-i);
                campo[(v<<9)+u]+=((p[l*nx+i]*(1-g)+p[l*nx+j]*g)*(1-f)+(p[r*nx+i]*(1-g)+p[r*nx+j]*g)*f)*(.45-.035*Math.log2(k));
            }
        }
    }
    function n(x,y){
        const i=floor(x),j=floor(y),a=x-i,b=y-j;
        const u=i&511,v=(i+1)&511,l=(j&255)<<9,r=((j+1)&255)<<9;
        return (campo[l+u]*(1-a)+campo[l+v]*a)*(1-b)+(campo[r+u]*(1-a)+campo[r+v]*a)*b;
    }
    // Dos siluetas de alas articuladas. El vuelo sigue sobre el plano del mar,
    // siempre bajo el cielo y detrás de las paredes de la calle.
    const pareja=[0,1].map(indice=>{
        const ave=document.createElement('canvas');
        ave.width=184;ave.height=112;
        ave.setAttribute('aria-hidden','true');
        Object.assign(ave.style,{position:'absolute',top:'0',left:'0',width:'5.9896%',height:'5.46875%',pointerEvents:'none',willChange:'transform'});
        playa.append(ave);
        const g=ave.getContext('2d');
        const cara=(a,b,c,color)=>{
            g.fillStyle=color;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.closePath();g.fill();
        };
        return (reloj,visibilidad)=>{
            // Las dos aves comparten la corriente, con diferente altura y fase.
            const tiempo=reloj+indice*1.24;
            const angulo=tiempo*.196+.32;
            const x=759+504*sin(angulo)+(indice?44:-43);
            const y=321+indice*43+39*sin(angulo*2+.23)+8*sin(tiempo*.77+indice);
            const factor=(indice?.78:1)*(.87+.16*Math.cos(angulo+.7));
            const planeo=S(.14,.79,sin(tiempo*1.48+indice*.85));
            const aleteo=tiempo*(indice?14.1:12.9);
            const giro=.94*Math.tanh(Math.cos(angulo)*3.2);
            const banco=.37*sin(angulo)+.16*sin(tiempo*.94);
            const u=Math.cos(giro),v=sin(giro);
            const cosB=Math.cos(banco),senB=sin(banco);
            const p=(a,b,c)=>{
                const alas=a*cosB-b*senB;
                return [alas*u+c*v, a*senB+b*cosB+.17*(alas*v-c*u)];
            };
            g.setTransform(2,0,0,2,92,56);g.clearRect(-48,-29,96,58);
            const pecho=p(0,1.9,1),espalda=p(0,-1.7,-.3),pico=p(0,.1,12),cola=p(0,2.1,-13.6);
            const ala=signo=>{
                const gesto=.28+.38*planeo*sin(aleteo)+signo*.03;
                const flex=.11+.64*planeo*sin(aleteo-.68);
                const codo=p(signo*13*Math.cos(gesto),-13*sin(gesto),.8);
                const pluma=p(signo*12*Math.cos(gesto),-13*sin(gesto)+3.6,-4);
                const punta=p(signo*(13*Math.cos(gesto)+15*Math.cos(flex)),-13*sin(gesto)-15*sin(flex)+2.4,-7);
                cara(espalda,codo,pecho,'#374f63');
                cara(pecho,codo,pluma,'#4b6173');
                cara(codo,punta,pluma,signo>0?'#394f63':'#40586a');
            };
            const fondo=v>0?1:-1;
            ala(fondo);
            cara(pico,pecho,espalda,'#304558');
            cara(cola,espalda,pecho,'#304558');
            cara(cola,p(-3,1,-14),pecho,'#385066');
            ala(-fondo);
            ave.style.opacity=String((indice?.75:.93)*visibilidad);
            ave.style.transform='translate3d('+((x/92-.5)*100)+'%,'+((y/56-.5)*100)+'%,0) scale('+factor+')';
        };
    });

    const luces=Array.from({length:550},()=>({
        x:azar()<.74?1530-342*azar()*azar():azar()*1536,
        y:458+azar()*227,phi:azar()*TAU,w:.42+azar()*2.2,speed:1.55+azar()*2.45
    }));
    const frente=new Float32Array(W),fuerza=new Float32Array(W),reflejo=new Float32Array(W);
    const arena=new Float32Array(W),cresta=new Float32Array(W);
    let vueloVisible=0;
    function ola(t){
        for(const ave of pareja) ave(t,vueloVisible);
        for(let i=0;i<W;i++){
            const x=i*1536/W;
            // Avance algo más corto que la retirada. La ola llega oblicua
            // y el desfase entre crestas varía a lo largo de la playa.
            const p=t*TAU/6.85+x*.00225+.26*sin(x*.008+t*.37)+.19*sin(t*.71);
            const q=sin(p-.22*sin(p));
            const nivel=sin(p+.28*sin(p))*12.4+sin(.51*p+x*.003)*3.1;
            const onda=2.2*sin(x*.014+t*.78)+1.4*sin(x*.023-t*.46)+2.35*n(x*.062,t*.65);
            frente[i]=742+x*.0048+nivel+onda;
            fuerza[i]=.50+.32*sin(p+1.12)+.11*q+.075*sin(.025*x-t*.63);
            reflejo[i]=S(1080,1540,x);
            arena[i]=759+x*.007+.9*sin(x*.007);
            cresta[i]=646+x*.004+10*sin(p+.82)+4*sin(.011*x-.55*t)+2*n(x*.053,t);
        }
        for(let j=0,at=0;j<H;j++){
            const y=Y0+(j+.5)*174/H;
            const cubre=S(680,707,y),viento=t*2.7;
            for(let i=0;i<W;i++,at+=4){
                if(i>200 && i<480 && y>693){rgba[at+3]=0;continue}
                const x=i*1536/W, sol=reflejo[i],energ=fuerza[i], f=frente[i];
                const ondas=n(.132*x+viento,y*.58-t*5.2);
                const rizos=n(.46*x-viento,1.27*y+t*3.1);
                const luz=ondas*.72+rizos*.46;
                const d=y-cresta[i]+ondas*2;
                const lomo=campana(d/5.8), valle=campana((d-8)/5.5);
                if(y<668){
                    // Los cambios de pendiente en la cresta recogen reflejos del cielo.
                    const luzR=(.64*lomo-.36*valle)*(.66+ondas)+.58*luz;
                    const b=luzR>0;
                    rgba[at]=b?198+sol*53:3;rgba[at+1]=b?234:56;rgba[at+2]=b?237-sol*38:77;
                    rgba[at+3]=Math.min(102,Math.abs(luzR)*112)*S(610,627,y)*S(668,660,y);
                    continue;
                }
                const fondo=n(x*.94+65,y*.88+33);
                const m=n(.32*x+.92*t,(y-.74*f)*.57-.65*t);
                const h=n(x*1.04-.62*t,(y-.87*f)*1.57+t*.91);
                const espuma=m+.63*h+.32*rizos;
                const delta=f-y+3.1*m+2*h;
                // La espuma se disuelve, deja un espejo húmedo y vuelve a entrar.
                const agua=S(-1.3,1.2,delta);
                const humedad=S(arena[i]+12,arena[i]-3,y);
                const tierra=S(694,746,y);
                const indice=S(668,717,y+8*ondas);
                const fina=campana((delta-1.6)/2.3);
                const borde=6+14*energ+4*sin(.052*x+.92*t);
                const aire=S(-.07,.7,espuma+.31+energ*.40-delta*.015);
                const espumaAlta=S(borde+16,borde-5,delta-11*m);
                const blanca=agua*sat(.79*fina+espumaAlta*(.16+.81*aire)*(.60+.54*energ));
                const sombra=campana((delta+1.4)/2.0);
                const brillo=sol*(26+103*S(.14,.46,luz)+24*indice);
                const surco=14*fondo+33*ondas+24*rizos+7*n(.34*x,y*1.35-t*5);
                const reflejada=brillo+surco;
                let R=46+indice*72+reflejada, G=111+indice*28+surco+brillo*.74,B=131+indice*10+surco+brillo*.41;
                const poro=14*fondo+5*rizos;
                const r=143+tierra*26+sol*47+poro,g=134+tierra*14+sol*35+poro,b=139+tierra*3+sol*12+poro;
                const mezcla=S(-1,15,delta);
                R=r+(R-r)*mezcla;G=g+(G-g)*mezcla;B=b+(B-b)*mezcla;
                const luzBlanca=232+52*h+17*m+9*sol;
                const oscura=29*sombra*(1-blanca);
                rgba[at]=R+(luzBlanca+9-R)*blanca-oscura;
                rgba[at+1]=G+(luzBlanca-G)*blanca-oscura;
                rgba[at+2]=B+(luzBlanca-5-9*sol-B)*blanca-oscura;
                rgba[at+3]=255*Math.max(agua*cubre,Math.min(cubre,humedad));
            }
        }
        bx.putImageData(pixels,0,0);
        ctx.clearRect(0,0,ancho,alto);
        ctx.save();ctx.translate(0,-inicio);
        ctx.drawImage(buffer,0,Y0,1536,174);
        ctx.fillStyle='#ffefd7';
        for(const a of luces){
            const pulso=sin(a.phi+a.speed*t);
            if(pulso<.32)continue;
            const h=(a.y-456)/229;
            ctx.globalAlpha=(pulso-.32)**2*(a.x>1220?.98:.39);
            const dest=a.w*(.5+h)*2.5;
            ctx.fillRect(a.x-dest*.5,a.y+sin(a.phi+t)*h*2,dest,.65+h);
        }
        ctx.globalAlpha=1;
        ctx.globalCompositeOperation='destination-out';
        ctx.fillStyle='#000';ctx.fill(barca);
        ctx.restore();
    }
    let id=0,ultimo=0,cerca=false,tiempo=0,intervalo=1000/25;
    function frame(ahora){
        if(!cerca||document.hidden||reducir.matches||signal.aborted){id=0;return}
        if(ahora-ultimo>=intervalo-1){
            tiempo+=Math.min(.085,(ahora-ultimo)*.001);
            ultimo=ahora;
            ola(tiempo);
            const coste=performance.now()-ahora;
            intervalo=coste>38?60:coste>21?48:40;
        }
        id=requestAnimationFrame(frame);
    }
    function actualizar(){
        if(cerca&&!document.hidden&&!reducir.matches&&!signal.aborted){
            if(!id){ultimo=performance.now();id=requestAnimationFrame(frame)}
        }else{cancelAnimationFrame(id);id=0}
        lienzo.hidden=reducir.matches;
        for(const ave of playa.querySelectorAll('canvas'))ave.hidden=reducir.matches||!cerca;
    }
    document.addEventListener('visibilitychange',actualizar,{signal});
    reducir.addEventListener?.('change',actualizar,{signal});
    signal.addEventListener('abort',()=>{cancelAnimationFrame(id);playa.querySelectorAll('canvas').forEach(el=>el.remove())},{once:true});
    return (paso,visible)=>{
        vueloVisible=S(.67,.92,paso);
        const nuevo=paso>.53&&visible;
        lienzo.style.opacity=String(S(.53,.87,paso));
        if(nuevo!==cerca){cerca=nuevo;actualizar()}
    };
}

export function paseo(raiz, alAbrir, alCruzar) {
    const buscar = selector => raiz.querySelector(selector);
    const vista = buscar('.calle-vista');
    const mundo = buscar('.calle-fachada');
    const andar = buscar('.calle-andar');
    const textoAndar = andar.querySelector('span');
    const sonido = buscar('.calle-audio');
    const mar = buscar('.calle-mar');
    const eventos = new AbortController();
    let agua;
    function orilla(){
        if(!agua && t>.34 && !pausa.matches){
            try {agua=crearOrilla(buscar('.calle-playa'),pausa,eventos.signal)}
            catch {agua=()=>{}}
        }
        agua?.(t,visible&&!entrando);
    }
    pausa.addEventListener?.('change',orilla,{signal:eventos.signal});
    const escuchar = (obj, tipo, fn) => obj.addEventListener(tipo, fn, {signal:eventos.signal});

    let t = 0, viaje = 0, cruce = 0, focal, origen;
    let fundirMusica;
    let visible = true, entrando = false, silencio = false;
    try { silencio = sessionStorage.getItem('marbella-mudo') === '1'; } catch {}

    function volumen() {
        mar.volume = (.092 + .273 * suave(t)) * (1 - cruce);
        orilla();
        if (fundirMusica) fundirMusica(suave(cruce));
    }
    // El silencio elegido se recuerda, pero solo el reproductor sabe si suena.
    function rotulo(fallo = false) {
        const activo = !mar.paused && !mar.error && !fallo;
        sonido.setAttribute('aria-pressed', String(activo));
        sonido.title = activo ? 'Silenciar el mar'
            : fallo ? 'Reintentar el sonido del mar' : 'Activar el sonido del mar';
    }
    function escucharMar() {
        if (silencio || entrando || !visible || document.hidden) return;
        volumen();
        if (mar.error) mar.load();
        if (mar.paused) mar.play().catch(error => {
            if (error.name !== 'AbortError' && mar.paused) rotulo(true);
        });
    }
    rotulo();
    escuchar(mar, 'playing', () => rotulo());
    escuchar(mar, 'pause', () => rotulo());
    escuchar(mar, 'error', () => rotulo(true));
    escuchar(sonido, 'click', () => {
        silencio = !mar.paused && !mar.error;
        if (silencio) mar.pause();
        else escucharMar();
        try { sessionStorage.setItem('marbella-mudo', silencio ? '1' : '0'); } catch {}
    });
    escuchar(document, 'visibilitychange', () => { if (document.hidden) mar.pause(); });
    escuchar(window, 'pagehide', () => mar.pause());

    function pintar() {
        // Primero rodear la esquina, luego avanzar entre las fachadas.
        raiz.classList.toggle('en-giro', t > .105 && t < .39 && !entrando);
        const lateral = suave(limitar(t / .24));
        // Terminar de rodear la arista antes de meternos en la calle.
        const avance = limitar((t - .18) / .82);
        const paso = avance < .12 ? avance * avance / .2256 : (avance - .06) / .94;
        const acercar = suave(limitar(cruce / .95));
        const x = origen + (-580 - origen) * lateral + (158 - origen) * acercar;
        const z = 3540 * paso + 885 * acercar;
        // La proyección de cada superficie es independiente. El fondo nunca
        // recorta las hojas, tampoco al cruzar el plano de una esquina.
        vista.style.setProperty('--x', -x + 'px');
        vista.style.setProperty('--z', (focal + z) + 'px');
        if (entrando) {
            const borde = (437 + x) * focal / Math.max(1, 1020 - z);
            vista.style.setProperty('--recorte', 'calc(50% + ' + borde + 'px)');
        }
        mundo.style.setProperty('--abrir', 102 * suave(limitar((cruce - .12) / .6)) + 'deg');
        const texto = t > .01 ? 'Volver a la puerta' : 'Pasear hasta el mar';
        if (textoAndar.textContent !== texto) textoAndar.textContent = texto;
        volumen();
    }
    function ajustar() {
        const {clientWidth:w, clientHeight:h} = vista;
        focal = Math.max(w / 1.60, h * 1.14);
        origen = Math.min(158, Math.max(0, 829 - w / focal * 510));
        vista.style.setProperty('--f', focal + 'px');
        // La orilla llena el horizonte sin estirar la barca. En vertical,
        // desplazar el encuadre hacia la barca al llegar a la playa.
        const anchoMar = Math.max(1680, 1230 * w / focal);
        const recorte = Math.max(0, anchoMar - 1220 * w / focal);
        vista.style.setProperty('--ancho-mar', anchoMar + 'px');
        vista.style.setProperty('--centro-mar', (-580 + Math.min(290, recorte * .38)) + 'px');
        pintar();
    }
    function animar(ms, tramo, fin) {
        cancelAnimationFrame(viaje);
        if (pausa.matches) { tramo(1); fin?.(); return; }
        const inicio = performance.now();
        function fotograma(ahora) {
            const k = limitar((ahora - inicio) / ms);
            tramo(k);
            if (k < 1) viaje = requestAnimationFrame(fotograma);
            else fin?.();
        }
        viaje = requestAnimationFrame(fotograma);
    }
    // En formato vertical el ángulo de lectura se alcanza algo antes.
    function esquina(){return vista.clientWidth < .8*vista.clientHeight ? .185 : .203}
    function caminar(destino, fin) {
        if (t === destino) { cancelAnimationFrame(viaje); fin?.(); return; }
        const desde = t;
        const parada=esquina();
        if(!fin && !pausa.matches && Math.min(desde,destino)<parada-.025 && Math.max(desde,destino)>parada+.025) {
            const ida=destino>desde;
            const duracion1=(ida?10750:6600)*Math.abs(parada-desde);
            const duracion2=(ida?6600:10750)*Math.abs(destino-parada);
            const alto=1500, total=duracion1+alto+duracion2;
            animar(total,k=>{
                const ms=k*total;
                t=ms<duracion1 ? desde+(parada-desde)*suave(ms/duracion1)
                    : parada+(destino-parada)*suave(limitar((ms-duracion1-alto)/duracion2));
                pintar();
            });
            return;
        }
        animar(Math.max(1, Math.abs(destino - desde) * (fin ? 1900 : 6500)), k => {
            t = desde + (destino - desde) * suave(k);
            pintar();
        }, fin);
    }
    function pasear() {
        if (entrando) return;
        escucharMar();
        caminar(t > .01 ? 0 : 1);
    }
    function abrir(ev) {
        ev.preventDefault();
        if (entrando) return;
        if (!alCruzar) raiz.scrollIntoView({block:'start', behavior:'instant'});
        escucharMar();
        entrando = true;
        raiz.classList.add('cruzando');
        // El gesto del visitante es necesario para autorizar el audio de la sala.
        if (alAbrir) fundirMusica = alAbrir(!silencio);
        caminar(0, () => {
            raiz.classList.add('abriendo');
            pintar();
            animar(1640, k => {
                cruce = k;
                pintar();
            }, () => {
                mar.pause();
                if (alCruzar) {
                    eventos.abort();
                    agua = null;
                    observador?.disconnect();
                    raiz.hidden = true;
                    alCruzar();
                } else {
                    const lista = document.getElementById('exposiciones');
                    if (lista) {
                        // Guardar la posición de la puerta antes de desplazar la vista.
                        if (location.hash !== '#exposiciones') history.pushState(null,'','#exposiciones');
                        lista.scrollIntoView({behavior:'instant'});
                        lista.focus({preventScroll:true});
                    } else {
                        // Si el visor 3D no está disponible, entrar en la sala 2D.
                        window.location.href = buscar('.calle-entrar').href;
                    }
                    raiz.classList.remove('cruzando','abriendo');
                    cruce = 0;
                    entrando = false;
                    pintar();
                }
            });
        });
    }

    raiz.hidden = false;
    raiz.classList.add('en-pie');
    ajustar();
    escuchar(window, 'resize', ajustar);
    escuchar(andar, 'click', pasear);
    raiz.querySelectorAll('[data-puerta],.calle-azulejo').forEach(el => escuchar(el,'click',abrir));
    escuchar(vista,'click', ev => {
        if (!ev.defaultPrevented && !entrando && !ev.target.closest('.calle-frente')) pasear();
    });
    escuchar(window,'keydown', ev => {
        if (entrando || !visible || ev.altKey || ev.metaKey || ev.ctrlKey || ev.defaultPrevented) return;
        if (ev.key === 'Enter' && !ev.target.closest?.('button,a')) return abrir(ev);
        const sentido = {ArrowUp:1,ArrowLeft:1,KeyW:1,KeyA:1,ArrowDown:-1,ArrowRight:-1,KeyS:-1,KeyD:-1}[ev.code];
        if (!sentido) return;
        ev.preventDefault();
        escucharMar();
        cancelAnimationFrame(viaje);
        t = limitar(t + sentido * (ev.repeat ? .008 : .04));
        pintar();
    });
    const observador = window.IntersectionObserver && new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio > .5;
        orilla();
        if (!visible) mar.pause();
    }, {threshold:[.5]});
    observador?.observe(raiz);

    if (!alCruzar) {
        escuchar(window, 'hashchange', ev => {
            if (new URL(ev.oldURL).hash === '#exposiciones' && !location.hash) {
                raiz.scrollIntoView({block:'start', behavior:'instant'});
                buscar('.calle-entrar').focus({preventScroll:true});
            }
        });
        return;
    }
    // Al salir desde la sala, recorrer el mismo umbral en sentido contrario.
    // La fachada se conserva en el DOM aunque se haya detenido el paseo.
    return function cerrarPuerta(alCerrar) {
        raiz.hidden = false;
        raiz.inert = true;
        ajustar();
        animar(1640, k => {
            cruce = 1 - k;
            pintar();
        }, alCerrar);
    };
}
