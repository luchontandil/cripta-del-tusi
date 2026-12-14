// Entorno de los tests: se importa lo primero en game.test.js, antes que server.js y store.js, para que
// el guardado no toque Upstash aunque haya credenciales (Render las tiene durante el build). Antes se ponía
// con «CRIPTA_TEST=1» en package.json, que no funciona en Windows (npm lanza los scripts con cmd.exe).
process.env.CRIPTA_TEST='1';
