# Cripta del tusi

Un juego táctico por turnos para el navegador, con tablero isométrico. Bajas por una cripta de 30 pisos repartidos en
tres actos. En cada piso eliges el camino: combate, élite, evento o tienda. Por el camino consigues equipo, mejoras
tus habilidades y peleas contra jefes. Se juega en solitario o en grupo, con hasta cuatro personas en la misma sala.

Hay varias clases: Valkyria, Arquero, Mago, Paladín y Ninja. Cada una tiene su propio juego de habilidades con PA y
PM, al estilo de Dofus. El 3D funciona con Three.js, que va incluido en el repositorio. No hace falta instalar nada
más.

## Cómo arrancarlo

Necesitas Node.js 20 o posterior. En la carpeta del proyecto:

```sh
npm start
```

Luego abre http://localhost:3000 en el navegador. El mismo servidor sirve la web y el multijugador.

Para probar el modo en grupo en un mismo ordenador, abre una segunda ventana en modo privado. En la primera, crea
una sala desde «Jugar con amigos». En la segunda, entra con el código. Desde otro dispositivo de la misma red, usa
la IP del ordenador que hace de servidor y el puerto 3000.

El puerto se puede cambiar con la variable `PORT`:

```sh
PORT=8080 npm start
```

## Tests

```sh
npm test
```

## Publicarlo

La parte web es estática, así que se puede publicar tal cual en GitHub Pages: se sirve desde la raíz de la rama
principal.

Para jugar en grupo por internet hace falta el servidor de Node funcionando en algún sitio con HTTPS, por ejemplo
Render. Usa `npm test` como comando de build y `npm start` como comando de inicio. Desde la versión de GitHub Pages
se puede escribir la dirección de ese servidor en «Jugar con amigos».

Las salas se guardan en memoria, así que un reinicio del servidor corta las partidas en curso. Las cuentas, las cartas
y los mapas personalizados se guardan en Upstash si el servidor tiene las variables `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`. Sin ellas, todo
funciona igual, pero esos datos no sobreviven a un reinicio.
