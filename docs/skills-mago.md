# Skills del Mago (id de clase: `mago`) — hoja nueva

Hoja del usuario, tal cual llegó (02-12-2026, versión corregida). Sustituye a las 3 habilidades antiguas.
Efectos: **hechos** (isometric.js, `skillFx`). Animaciones de lanzamiento: **de relleno**; las nuevas deben soltar el hechizo a los `M_CAST` (260 ms). Estado: ⏳ pendiente · ✅ implementada.

| Estado | Nombre del skill | Tipo | Elementos | Coste | Daño Base | Lanzamiento/ Área | Alcance | ¿Modificable? | ¿Línea de visión? | Usos / Cooldown | Efecto secundario | Descripción |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ✅ | Misil mágico | Activo | Mágico, Físico | 2 PA | 2–4 (+2 por nivel) | En línea recta · un objetivo | 1–5 | Sí | Sí | 2 por turno · sin cooldown | Ninguno. Nivel 3: +10 % de crítico con esta habilidad | Un proyectil de energía pura que nunca se desvía. Se alimenta tanto de tu magia como de tu fuerza. |
| ✅ | Carga mágica | Activo | Mágico | 1 PA | - | 0 | | No | No | 3 veces por turno, 2 turnos de cooldown | - | Cada uso añade una carga mágica (1 turno de duración) (acumulable 3 veces). El daño del siguiente skill hace un 5 % de daño extra por carga y se pierden las cargas |
| ✅ | Furia mágica | Pasivo | Ninguno | -- | — | — | — | | — | Siempre activo | 15 % de daño mágico; recibes un 30 % más de daño físico | Recibes un 30 % más de daño físico, pero haces un 15 % más de daño mágico. |
| ✅ | Témpano | Activo | Mágico, Hielo | 2 PA | 2 - 3 | Single target | 6 | Sí | Sí | 2 por turno | 30 % de sacar 1 PM | Lanza una estalactita afilada al objetivo, con la probabilidad de bajar su velocidad, Lanza un proyectil helado |
| ✅ | Escarcha | Activo | Mágico, Hielo | 3 PA | 2 - 5 | Normal · área 3×4 al frente (−20 % de daño por casilla desde el centro, mínimo 60 %) | 1 (no, fijo) | Sí | Sí | 1 por turno · sin cooldown | 50 % de probabilidad de ralentizar: −1 PM en el próximo turno del objetivo. Nivel 3: +25 % de probabilidad | Un aliento helado barre lo que tienes delante y puede entumecer a quien alcance. |
| ✅ | Glaciación | Activo | Mágico, Hielo | 4 PA | 4 - 6 | Área de 2 en cruz | 5 | Sí | Sí | 1 por turno · sin cooldown | 50 % de probabilidad de ralentizar: −1 PM en el próximo turno del objetivo | Hace caer del cielo una púa de hielo que hace daño en cruz. Esta misma puede sacar PM |
| ✅ | Invierno gélido | Activo | Mágico, Hielo | 5 PA | 4 % of enemy MAX HP | 0 | 99 | No | No | 1 por turno, 5 turnos de CD | Duración de 2 turnos. | Al castearlo hace daño, y al inicio del siguiente turno también. |
| ✅ | Chispa | Activo | Mágico, Rayo | 2 PA | 1 - 5 | Single target | 6 | Sí | Sí | 2 por turno, sin cooldown | - | Electrifica a un enemigo, haciendo que el siguiente skill haga un 20 % más de daño |
| ✅ | Trueno | Activo | Mágico, Rayo | 3 PA | 3 - 11 | Single target | 7 | Sí | Sí | 1 por turno, sin cooldown | - | Hace caer un rayo desde el cielo que daña al objetivo. |
| ✅ | Rayo en cadena | Activo | Mágico, Rayo | 4 PA | 2 - 9 | Single target, rebote en 2 objetivos más a 3 o menos casillas | 6 | Sí | Sí | 1 por turno, 1 turno de CD | - | Lanza un rayo a un objetivo el cual rebota a otro enemigo a 3 casillas o menos, hasta 3 veces máximo. |
| ✅ | Tormenta | Activo | Mágico, Rayo | 5 PA | 2 to 6 % or enemy MAX HP | 0 | 99 | No | No | 1 por turno, 5 turnos de CD | - | Cae un rayo del cielo a cada enemigo dañándolo en base a su vida máxima. |
| ✅ | Llamilla | Activo | Mágico, Fuego | 2 PA | 3 - 6 | Single target | 6 | Sí | Sí | 2 por turno, sin cooldown | 20 % de chance de quemar | Lanza una bola de fuego que daña al objetivo con la probabilidad de causarle quemadura |
| ✅ | Bola de fuego | Activo | Mágico, Fuego | 3 PA | 4–5 (+1 por nivel) | Normal · área en cruz (−20 % de daño por casilla desde el centro, mínimo 60 %) | 2–5 (sí) | Sí | Sí | 1 por turno · sin cooldown | 20 % de probabilidad de quemar: arde 2 turnos y pierde ¼ del daño al empezar cada uno. Nivel 3: +20 % de probabilidad | Una esfera ardiente que estalla al llegar y puede dejar a los enemigos en llamas. |
| ✅ | Meteorito | Activo | Mágico, Fuego | 4 PA | 4 - 9 | Área de 3 | 6 | No | Sí | 1 por turno, 1 turno de CD | 60 % de chance de quemar a los enemigos alcanzados | Cae del cielo una bola de fuego que explota en un gran área que hace daño y deja quemadura. |
| ✅ | Tierra quemada | Activo | Mágico, Fuego | 5 PA | 8 - 10 | Área de 5 | 6 | No | No | 1 por turno, 5 turnos de CD | Deja el área de impacto quemada. | Deja el área de efecto quemando durando 2 turnos, y a cualquier enemigo que la pise sufre daño. |

## Decisiones
- **Iniciales**: una básica de cada elemento: Témpano (hielo), Chispa (rayo) y Llamilla (fuego).
- **Furia mágica** sigue como carta pasiva (no ocupa hueco de habilidad): el Mago tiene 14 activas.
- **Carga mágica**: +10 % por carga (máx. 3, +30 %); se pierden al acabar el turno; las gasta la siguiente habilidad
  con daño (en área, para todos los alcanzados). Recarga de 2 turnos al acabar el turno (`lateCooldown`).
- **Témpano**: 1-6, 30 % de −1 PM. **Escarcha**: área 3×4 desde la casilla de delante, alcance fijo.
- **Glaciación**: cruz de 2 por brazo (9 casillas) a 1-5, 50 % de −1 PM.
- **Invierno gélido**: a todos los enemigos del mapa, 4 % de su vida máxima ahora y otra vez al empezar su turno.
  **Tormenta**: a todos, 2-6 % (tirada por enemigo). Ambas: jefes la mitad; **escalan con el % de daño mágico y de
  su elemento** del Mago (nivel incluido) y después cuenta la resistencia del enemigo (03-12-2026).
- **Chispa**: electrifica; el siguiente golpe del Mago a ese enemigo hace +20 % (hasta el final de su próximo turno).
- **Rayo en cadena**: 2 saltos (3 objetivos), cada uno a ≤3 casillas del anterior, sin repetir, −25 % por salto.
- **Llamilla**: 1-6, 20 % de quemar. **Meteorito**: círculo de radio 3, 60 % de quemar, no daña aliados.
- **Tierra quemada**: círculo de radio 2; 8-10 al caer y el suelo arde 2 turnos del Mago: quien entre o empiece su
  turno ahí arde (¼ del golpe medio, 2 turnos).
- Efectos hechos (03-12-2026): piezas propias por elemento (círculos rúnicos, misil arcano, carámbano, ventisca y polvo de hielo,
  nubes de tormenta, llamita, meteorito, suelo en brasas). Animaciones de lanzamiento: de relleno; soltar a los `M_CAST` (260 ms).

## Equilibrio (02-12-2026, `tools/balance/sim.mjs`)
Objetivo: el Mago, el mejor en área pero con poco alcance y sin defensas; la Valkyria, más aguante; el Arquero, mucho
alcance pero menos daño.
- Mago: vida 30 → **33** (aguanta algo menos que el Arquero). Témpano 3-5 → **2-4** y +1 por rango (era lo que más pegaba).
- Arquero (menos daño al final): Flecha helada, Dardo pestilente y Ramo helado pasan a **+1 por rango**.
- Resultado (daño por turno a 1 enemigo / a un grupo de 3): piso 20 — Valkyria 205/313, Arquero 184/245,
  Mago 184/312; piso 30 — Valkyria 319/484, Arquero 302/400, Mago 309/540.


## Mejoras por nivel de las habilidades sin daño (dic. 2026)
- Carga mágica: base +15 % por carga (antes +10 %; 3 PA por +30 % no compensaba); +20 % → +25 % en los niveles 2 y 3.
- Invierno gélido: 4 % → 5 % → 6 % de la vida (dos golpes); recarga 4 en el nivel 3.
- Tormenta: base 4–8 % (antes 2–6 %: valía la mitad que Invierno gélido con el mismo coste); 5–9 % → 6–10 %, recarga 4 en el nivel 3.
Números provisionales: se reequilibrarán.
