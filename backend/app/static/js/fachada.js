// Un solo enlace para tocar la foto, pulsar el botón o entrar con el teclado.
(function () {
    const fachada = document.querySelector('.fachada');
    const puerta = fachada.querySelector('.fachada-acceso');
    const catalogo = document.getElementById('exposiciones');
    let espera;

    function entrar(evento) {
        if (evento && evento.target !== fachada) return;
        clearTimeout(espera);
        fachada.removeEventListener('transitionend', entrar);
        if (location.hash !== puerta.hash) history.pushState(null, '', puerta.hash);
        catalogo.scrollIntoView({ behavior: 'auto' });
        catalogo.focus({ preventScroll: true });
        fachada.classList.remove('abriendo');
    }

    window.addEventListener('hashchange', function (evento) {
        if (new URL(evento.oldURL).hash === puerta.hash && !location.hash) {
            fachada.scrollIntoView({ behavior: 'auto' });
            puerta.focus({ preventScroll: true });
        }
    });

    puerta.addEventListener('click', function (evento) {
        if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        evento.preventDefault();
        if (fachada.classList.contains('abriendo')) return;
        fachada.classList.add('abriendo');
        fachada.addEventListener('transitionend', entrar);
        // No bloquear el acceso si el navegador cancela la transición.
        espera = setTimeout(entrar, 1200);
    });
})();
