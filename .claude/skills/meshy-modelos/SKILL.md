---
name: meshy-modelos
description: Crear modelos 3D para Cripta del tusi con Meshy (personajes, enemigos, jefes, props) y llevarlos al juego en Three.js. Úsalo cuando el usuario pida generar, texturizar, riggear o animar un modelo con Meshy, o meter un GLB de Meshy en el juego.
---

# Modelos 3D con Meshy para Cripta del tusi

Todo en español, como el resto del proyecto. Este skill se apoya en el skill global **meshy-3d-generation**
(detalles del CLI). Si no está en tu lista de skills, instálalo (paso 1).

## 0. Antes de nada: cuadra con el canon

El juego **no carga GLB todavía**: los personajes salen de código en `models3d.js` (low-poly PS1, 4–5 cabezas,
color de vértice, caras de 16×16; ver `CLAUDE.md` §5). Un modelo de Meshy es otra estética y otro pipeline.
Pregunta una vez, si no está claro, para qué es:

- **Referencia o prototipo** (ver la idea, sacar capturas, inspirar un modelo procedural con el skill img2threejs):
  solo se genera y se guarda; no se toca el código.
- **Asset del juego** (sustituir o añadir una miniatura): además hay que integrarlo (§5), y eso es un cambio de
  arquitectura que el usuario tiene que aprobar aparte.

## 1. Preparar Meshy (una vez por máquina)

1. `node --version`: hace falta **22.12 o más**. Si es más viejo, pide permiso e instálalo (en Windows:
   `winget install --id OpenJS.NodeJS.LTS -e`). La versión nueva solo la ve una terminal nueva; en la misma sesión
   antepón `C:\Program Files\nodejs` al PATH.
2. `meshy --version`: si falta o es menor que 0.8.6, `npm install -g meshy-cli@0.8`.
3. Si falta el skill global: `npx -y skills add meshy-dev/meshy-3d-agent --skill meshy-3d-generation --skill meshy-3d-printing -g -y -a claude-code`
   (se carga en la siguiente sesión; mientras, sigue este archivo).
4. `meshy auth status --format json --no-update-check`. Si no da `authenticated: true` y `verified: true`:
   - Lanza `meshy auth login --device --format json --no-update-check` **en segundo plano**, con stderr a un archivo,
     y lee de ahí la línea `Enter code XXXX-XXXX at https://www.meshy.ai/oauth/device`.
   - **Ábrele la página en el navegador** (`Start-Process <url>` en Windows, `xdg-open` en Linux) y dale el código
     en un mensaje con los pasos: iniciar sesión, escribir el código, aprobar. No le pidas que pegue nada.
   - Espera a que el proceso termine y vuelve a comprobar `auth status`. Si el código caduca (10 min), lanza otro login.
5. `meshy balance --format json --no-update-check` para ver los créditos.

En la sesión de la nube (`/home/claude/...`) nada de esto viene hecho: repítelo allí. En el PC del usuario ya está
instalado (Node 26, CLI 0.8.8, sesión iniciada).

**Plan de Meshy**: las cuentas gratuitas no pueden crear tareas (error 402 `plan_upgrade_required`, salida 9) aunque
tengan créditos. Si pasa, díselo y para; no reintentes.

## 2. Costes: siempre presupuesto y «sí» antes de gastar

Antes de **cada** paso de pago, di qué cuesta y espera su OK. Un «sí» cubre el plan presupuestado, no repeticiones ni
pasos extra. Precios de https://docs.meshy.ai/api/pricing.md (leídos el 30/11/2026; vuelve a mirarlos si pasó tiempo):

| Paso | Créditos |
|---|---|
| Texto a 3D, malla smart topology (`meshy-t2.5`/`t2`) | 5 |
| Texto a 3D, malla estándar (`meshy-7.1`) | 20 |
| Texturas (refine), 2K o 4K / 8K | 10 / 15 |
| Imagen a 3D smart topology con textura 2K–4K | 15 |
| Imagen de referencia (texto a imagen, GPT) | 9 |
| Rigging (trae **caminar y correr gratis**) | 5 |
| Animación de la biblioteca, por acción | 3 |
| Remesh / UV / convertir formato | 5 / 5 / 1 |

`meshy make "<descripción>" --dry-run` da la estimación oficial de la ruta texto→textura sin gastar nada. Al terminar
cada tarea, informa del `consumed_credits` real.

## 3. Recetas

Usa siempre `--format json --no-update-check`, `create --async` una sola vez y luego `wait` sobre ese ID (sin bucles
propios). Guarda cada ID de tarea: sirven para seguir sin regenerar.

**Prompt con el canon del juego**: describe el bicho y añade el estilo, por ejemplo
`dark medieval fantasy, dark synth mood with saturated neon accents (violet, magenta, cyan, ember red) on eyes, runes and magic, stylized low-poly PS1-era game character, 4-5 heads tall, chunky readable shapes, hand-painted textures`.
Tono del juego en `CLAUDE.md` §5. Si el usuario pide «realista», respétalo.
Mejor aún: si existe un modelo del juego parecido, genera desde su render (`docs/production/references/`), como el
murciélago. **Avisa antes** de que la imagen se sube a Meshy.

### Personaje, enemigo o jefe que se mueve (ruta texto, ~20 créditos)

```bash
meshy text-to-3d create --mode preview --prompt "<descripción>, standing in A-pose with arms held clear of the body, full body" --model-type smart-topology --target-polycount 5000 --pose-mode a-pose --target-formats glb --async --format json --no-update-check
meshy text-to-3d wait <PREVIEW_ID> --timeout 600 --format json --no-update-check
meshy text-to-3d create --mode refine --preview-task-id <PREVIEW_ID> --enable-pbr true --texture-resolution 2k --target-formats glb --async --format json --no-update-check
meshy text-to-3d wait <REFINE_ID> --timeout 600 --format json --no-update-check
```

- **Polígonos**: para el tablero con 4 héroes y varios enemigos, 3.000–8.000 triángulos (el máximo de t2.5 es 30.000).
- **Textura 2K**: con 4K cada GLB pesa ~27 MB, demasiado para GitHub Pages. 4K solo si es para capturas.
- **Mira la vista previa** antes de riggear: `meshy download --resource text-to-3d --task-id <REFINE_ID> --asset thumbnail.primary --output <ruta>.png --workspace <carpeta>`,
  ábrela con Read y enséñasela al usuario. Si no se parece a lo pedido, propón repetir (con su coste).
- **Comprueba caras** y riggea (altura en metros; un héroe ~1,7, un goblin ~1,2):

```bash
meshy download --resource text-to-3d --task-id <REFINE_ID> --model-format glb --output <carpeta>/_work/textured.glb --workspace <carpeta>
meshy inspect faces --model <carpeta>/_work/textured.glb --max-faces 300000 --format json --no-update-check
meshy rigging create --input-task-id <REFINE_ID> --height-meters 1.2 --async --format json --no-update-check
meshy rigging wait <RIG_ID> --timeout 600 --format json --no-update-check
meshy download --resource rigging --task-id <RIG_ID> --list --format json --no-update-check
```

- Del rig descarga (gratis) con `--asset`: `result.rigged_character_glb_url` (personaje) y, para las animaciones,
  `result.basic_animations.walking_armature_glb_url` / `running_armature_glb_url` (**solo esqueleto + clip**, pesan
  poco y se aplican al mismo rig). Los `walking_glb_url`/`running_glb_url` llevan la malla entera otra vez.
- FBX solo si el usuario lo pide (para el juego web basta GLB).
- Otras acciones (idle, ataque, golpe, muerte): `meshy animation-catalog list --search <palabra>` (gratis) y
  `meshy animate create --rig-task-id <RIG_ID> --action-ids <id1,id2,...>` (3 créditos por acción, hasta 10 en un archivo).
  Estados que pide el juego: idle/walk/attack/hit/death/cast.

### Prop u obstáculo (sin rig, ~15 créditos)

Igual que arriba sin `--pose-mode` ni rigging, con `--target-polycount` 500–2.000.

### Si el usuario quiere controlar el aspecto antes del 3D

Ruta imagen (~29 créditos con rig): `meshy text-to-image create --ai-model gpt-image-2-5-flare --prompt "..." --pose-mode a-pose`,
**enséñale la imagen y termina el turno**; solo tras su visto bueno,
`meshy image-to-3d create --input-task-id <IMG_ID> --model-type smart-topology --target-polycount 5000 --pose-mode a-pose`.
También sirve una ilustración suya de `tiles/card_<clase>.jpg` o de `docs/production/references/` con `--image-url`.

## 4. Dónde se guardan

- `models/<nombre>/` en la raíz del repo: `<nombre>.glb`, `<nombre>_walk.glb`, `<nombre>_run.glb`, `<nombre>_preview.png`
  y un `README.md` corto con los IDs de tarea (malla, textura, rig), el prompt y los créditos gastados.
- `_work/` (copias intermedias) no se sube: bórrala al acabar.
- Antes de subir, mira el peso (`ls -la`). Más de ~10 MB por archivo: avisa y propón textura 2K o remesh.

## 5. Meterlo en el juego (solo si el usuario lo aprueba)

Hoy falta todo esto; hazlo como un cambio propio, siguiendo `docs/production/THREEJS_BROWSER.md`:

1. **Loader**: el repo trae three.js r187 sin addons. Copia `examples/jsm/loaders/GLTFLoader.js` y
   `examples/jsm/utils/BufferGeometryUtils.js` de **la misma versión r187** (p. ej. a `vendor/three/`) y cambia su
   `import ... from 'three'` por la ruta relativa a `three.module.js`. Nada de CDN ni de otra copia de three.
2. **Servidor**: `server.js` no conoce `.glb`; añade `glb:'model/gltf-binary'` al objeto `mime`.
3. **Adaptador** en `models3d.js`: carga cada GLB una vez (caché), clona con `SkeletonUtils.clone` si hay varias
   instancias, y devuelve la misma forma que usan los consumidores de `miniature()` (`{root, figure, legs, arms, head, animate}`),
   con un `AnimationMixer` que cambia de clip según el estado. `miniature()` es síncrona: precarga los GLB antes del
   combate en vez de volverla async.
4. **Escala y orientación**: mide la caja del modelo y ajústalo a la altura de las miniaturas actuales; comprueba en
   vista isométrica y cenital.
5. Carga `threejs-skills` antes de escribir el código (CLAUDE.md §7).

## 6. Cierre

- Capturas (Laboratorio, `tools/capture/`) antes de preguntar si se sube; flujo de subida de `CLAUDE.md` §1
  (pull → tests → preguntar → `scripts/deploy.sh`). Nunca subas sin su «sí».
- Respuesta final: rutas de los archivos, vista previa, IDs de tarea, créditos gastados y lo que no se comprobó.

## Historial

- 30/11/2026 · Goblin carroñero del pantano (prueba, realista, texturas 4K, rig 1,2 m, caminar y correr):
  malla `01a22ab8-f43a-777e-8394-005961cf1b40`, textura `01a22ab9-e6bb-7695-9b55-fbf3fb8713cc`,
  rig `01a22aba-f1b4-7620-83df-937490170eb7`. 20 créditos. No está en el repo.
