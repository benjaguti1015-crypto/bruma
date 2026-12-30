// La puerta del garage se abre solo en la primera visita de la sesión.
try {
  if (sessionStorage.getItem("gb-puerta")) document.documentElement.classList.add("sin-puerta");
  sessionStorage.setItem("gb-puerta", "1");
} catch {}
