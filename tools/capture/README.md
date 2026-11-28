# Capturas de pantalla (Playwright)

Scripts para enseñar al usuario capturas antes de subir cambios visuales. Necesitan el servidor local:

```
PORT=3000 node server.js &          # reinícialo tras cambiar archivos (cachea los estáticos)
python3 -I tools/capture/entry.py    # página de inicio: entry.png, entry-m.png, full-entry*.png
python3 -I tools/capture/lobby.py    # sala multijugador con 3 jugadores: lobby.png, lobby-m.png
MODE=plates python3 -I tools/capture/lab.py   # Laboratorio (ver los modos en el propio script)
```

- Usan Chrome con SwiftShader (`/usr/bin/google-chrome`); ajusta la ruta si en tu entorno es otra.
- Registran/inician sesión como `passa` / `secreto123` **en el servidor local** (cuenta de pruebas en memoria, no la real).
- `lab.py` entra al Editor de mapas → Probar → Empezar prueba e inyecta en `client.js` ayudas como
  `__st()` (estado), `__sync()`, `__render()`, `__fx(e)`, `__paint(...)`. Modos: `pause`, `plates`, `zoom`, `cast`,
  `gif`, `shield`, `guard`, `minion`, `near`, `stats`, `info`, `perf`, `lat`…
- Las imágenes salen en `/home/claude/shots/`.
