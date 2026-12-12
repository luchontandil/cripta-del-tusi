# Iconos pintados de las habilidades

- Fecha: 03/12/2026 · Créditos: 48 (4 hojas de imagen a imagen en Meshy, 12 cada una).
- Cada clase tiene una hoja 4×4 generada desde su ilustración (`tiles/card_<clase>.jpg`) como referencia de estilo, con
  un icono por habilidad en el orden de `classes.<clase>.skills` y las casillas sobrantes vacías. Tareas:
  Valkyria `01a2396a-b678-748c-920a-f6755c7bb898`, Arquero `01a2396d-afe4-7170-926a-b8b109771f1d`,
  Ninja `01a2396d-b7e6-7683-8601-b81a1e0158d8`, Mago `01a2396d-c0ef-7601-853f-d79aca6c1654`.
- Se cortan con `tools/icons/cortar.mjs` a 96×96 PNG: `<clase>/<habilidad>.png`, con el nombre en minúsculas, sin tildes
  y con guiones. `spellIcon` (art.js) los usa si la habilidad está en `skillImageSets`; si no, el dibujo por código.
- El Paladín (`mistico`) aún no tiene: su kit va a cambiar.
- Un test de game.test.js comprueba que cada habilidad de estas clases tiene su PNG: si renombras una, renombra el icono.
- Enemigos (12/12/2026, 24 créditos): 2 hojas de imagen a imagen con iconos de héroes como referencia de estilo, una casilla
  por habilidad de `monsterSkills`; `enemigos/<habilidad>.png`. Tareas `01a267dc-2b50-768c-be56-025e4ca5068d` (actos 1–2) y
  `01a267dc-3653-70f3-9773-4e6d87218d4b` (acto 3). Se ven en la ficha del enemigo.
