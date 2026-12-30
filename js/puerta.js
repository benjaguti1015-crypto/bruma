// La puerta del garage se abre cada vez que se carga la página.
// Solo se salta al volver desde el seguimiento del pedido.
if (document.referrer.startsWith(location.origin + "/pedido")) document.documentElement.classList.add("sin-puerta");
