// Coordenadas en píxeles de la fachada. El eje Z positivo recorre el callejón
// hacia la playa. Las hojas giran alrededor de las dos jambas, en 3D.
const limitar = n => Math.min(1, Math.max(0, n));
const suave = n => n * n * (3 - 2 * n);
const pausa = matchMedia('(prefers-reduced-motion: reduce)');

export function paseo(raiz, alAbrir, alCruzar) {
    const buscar = selector => raiz.querySelector(selector);
    const vista = buscar('.calle-vista');
    const mundo = buscar('.calle-fachada');
    const andar = buscar('.calle-andar');
    const textoAndar = andar.querySelector('span');
    const sonido = buscar('.calle-audio');
    const mar = buscar('.calle-mar');
    const eventos = new AbortController();
    const escuchar = (obj, tipo, fn) => obj.addEventListener(tipo, fn, {signal:eventos.signal});

    let t = 0, viaje = 0, cruce = 0, focal, origen;
    let fundirMusica;
    let visible = true, entrando = false, silencio = false;
    try { silencio = sessionStorage.getItem('marbella-mudo') === '1'; } catch {}

    function volumen() {
        mar.volume = (.19 + .43 * t) * (1 - cruce);
        if (fundirMusica) fundirMusica(suave(cruce));
    }
    function rotulo() {
        sonido.setAttribute('aria-pressed', String(!silencio));
        sonido.title = silencio ? 'Activar sonido' : 'Silenciar sonido';
    }
    function escucharMar() {
        if (silencio || entrando || !visible || document.hidden) return;
        volumen();
        if (mar.paused) mar.play().catch(rotulo);
    }
    rotulo();
    escuchar(sonido, 'click', () => {
        silencio = !silencio;
        rotulo();
        if (silencio) mar.pause();
        else escucharMar();
        try { sessionStorage.setItem('marbella-mudo', silencio ? '1' : '0'); } catch {}
    });
    escuchar(document, 'visibilitychange', () => { if (document.hidden) mar.pause(); });
    escuchar(window, 'pagehide', () => mar.pause());

    function pintar() {
        // Primero rodear la esquina, luego avanzar entre las fachadas.
        const lateral = suave(limitar(t / .23));
        const paso = limitar((t - .16) / .84);
        const acercar = suave(limitar(cruce / .95));
        const x = origen + (-580 - origen) * lateral + (158 - origen) * acercar;
        const z = 3540 * paso + 885 * acercar;
        // La proyección de cada superficie es independiente. El fondo nunca
        // recorta las hojas, tampoco al cruzar el plano de una esquina.
        vista.style.setProperty('--x', -x + 'px');
        vista.style.setProperty('--z', (focal + z) + 'px');
        if (entrando) {
            const borde = (425 + x) * focal / Math.max(1, 1020 - z);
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
    function caminar(destino, fin) {
        if (t === destino) { cancelAnimationFrame(viaje); fin?.(); return; }
        const desde = t;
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
                    observador?.disconnect();
                    raiz.hidden = true;
                    alCruzar();
                } else {
                    const lista = document.getElementById('exposiciones');
                    lista.scrollIntoView({behavior:'instant'});
                    lista.focus({preventScroll:true});
                    if (location.hash !== '#exposiciones') history.pushState(null,'','#exposiciones');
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
        if (!visible) mar.pause();
    }, {threshold:[.5]});
    observador?.observe(raiz);
}
