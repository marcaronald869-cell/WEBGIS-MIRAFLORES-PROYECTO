WEBGIS - INSTRUCCIONES DE USO
========================================

CONTENIDO
---------
index.html          Página principal del visor.
css/estilos.css     Estilos de la interfaz.
js/app.js           Código JavaScript y lógica Leaflet.
data/               Los siete GeoJSON exportados desde QGIS.
svg/                Iconos SVG de ejemplo con los nombres esperados.

CAPAS CARGADAS
--------------
CLINICA.geojson     25 puntos
COLEGIOS.geojson    63 puntos
COMERCIO.geojson    887 puntos
HOTEL.geojson       121 puntos
PARQUES.geojson     114 polígonos
TRANSPORTES.geojson 84 puntos
TURISMO.geojson     15 puntos
Total: 1,309 entidades en los archivos revisados.

CÓMO ABRIR EL PROYECTO EN VISUAL STUDIO CODE
--------------------------------------------
1. Descomprime el archivo ZIP.
2. Abre la carpeta WEBGIS_MIRAFLORES en Visual Studio Code.
3. Instala la extensión Live Server, si todavía no la tienes.
4. Haz clic derecho en index.html y selecciona "Open with Live Server".
5. Se abrirá el visor en el navegador.

IMPORTANTE: No abras index.html haciendo doble clic (file://). Los navegadores
bloquean normalmente la lectura fetch() de archivos GeoJSON locales desde
ese protocolo. Utiliza Live Server o un servidor web local.

ICONOS SVG
----------
La carpeta svg incluye iconos de ejemplo funcionales. En el conjunto de
archivos recibido para esta generación no aparecieron los SVG originales
como archivos independientes. Puedes reemplazar los ejemplos por tus SVG,
conservando exactamente estos nombres:
clinicas.svg, colegios.svg, comercio.svg, hoteles.svg,
parques.svg, transporte.svg y turismo.svg.
No será necesario modificar app.js si mantienes los nombres y la carpeta.

SOBRE GEOSERVER
---------------
Esta versión lee los GeoJSON locales de la carpeta data. Aunque está preparada
como base para el proyecto WebGIS, todavía no consulta GeoServer porque no se
han indicado la URL del servidor, el workspace ni los nombres publicados de
las capas. En js/app.js se dejó documentada la forma de integrar WMS y WFS
cuando se tengan esos datos.

NOTAS DE DATOS
--------------
Los GeoJSON se revisaron con CRS84 / WGS 84 y coordenadas longitud-latitud.
Las seis capas puntuales se dibujan con SVG y PARQUES se dibuja como polígono.
Los popups presentan los atributos disponibles y omiten los valores vacíos.

NOVEDADES DE ESTA VERSIÓN
-------------------------
- Panel lateral con capas (interruptor, contador y botón "Solo"), mapas base
  (Claro, Calles, Satélite) y estadísticas.
- Clústeres de puntos: los 887 comercios se agrupan y se separan al acercar.
- Búsqueda sin distinguir tildes, con navegación por teclado (flechas, Enter).
- Popups con color por categoría y enlace "Cómo llegar".
- Adaptado a móvil (el panel se oculta y se abre con el botón Capas).

Si el servicio de mapas base no se muestra, comprueba tu conexión a Internet.
Leaflet y las teselas base se cargan desde servicios externos.
