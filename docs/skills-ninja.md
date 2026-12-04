# Skills del Ninja (id de clase: `sombra`) — propuesta nueva

Hoja del usuario, tal cual llegó (29-11-2026). Sustituye al kit antiguo de 8 habilidades.
Estado: ⏳ pendiente de aclarar mecánicas · ✅ implementada.

| Estado | Nombre del skill | Tipo | Elementos | Coste | Daño Base | Lanzamiento/ Área | Alcance | ¿Modificable? | ¿Línea de visión? | Usos / Cooldown | Efecto secundario | Descripción |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ✅ | Capa de invisibilidad | Buff | Ninguno | 2 PA | - | 0 Single target | 0 | No | No | 4 turnos de CD | Se da 2 PM | Se cubre con un velo que hace invisible al lanzador durante 2 turnos y se da 2 PM |
| ✅ | Viscerar | Activo | Físico, Sangrado | 3 PA | 4 - 6 (20) | 0 Single target | 1 | No | Sí | 2 veces por turno | Gasta los puntos de combo | Puñalada CaC que aumenta sus daños dependiendo de los puntos de combo que tiene el lanzador. |
| ✅ | Paso Kinkou | Buff | Físico | 2 PA | - | Single target | 1 - 6 | Sí | Sí | 1 turno de CD | Se da 3 puntos de combo | Teletransporta al lanzador al objetivo y se da 3 puntos de combo. |
| ✅ | Concentración | Buff | Ninguno | 1 PA | - | Single target | 0 | No | Sí | 1 vez por turno | - | Se da 2 puntos de combo. |
| ✅ | Dagazo | Activo | Físico, Sangrado | 3 PA | 4 - 6 (20) | Single target | 1 | No | Sí | 2 veces por turno | Envenena al objetivo enemigo | Cuchillada que envenena al enemigo causando daño físico y caótico. El daño depende de los puntos de combo |
| ✅ | Shurikem | Activo | Físico, Sangrado | 3 PA | 12 - 14 | Single target | 1 - 6 | No | Sí | 2 veces por turno | Aplica sangrado al enemigo objetivo | Lanza un shuriken que causa daño físico y daño de sangrado al enemigo objetivo |
| ✅ | Danza de las hojas | Activo | Físico, Sangrado | 4 PA | 8 - 12 | Área 2x2 desde el lanzador | 0 | No | Sí | 3 veces por turno como máximo | Si un enemigo muere por el daño infligido por esta habilidad, se le devuelven 3 PA al lanzador. | Aplica una danza de las hojas que corta todo lo que está a 2 casillas o menos, infligiendo daño físico y sangrado. La habilidad si mata a alguien se le devuelven 3 PA |
| ✅ | Kunai Voltaico | Activo | Rayo | 3 PA | 3 - 7 | Single target | 1 - 5 | No | Sí | 2 veces por turno | Rebota con los enemigos a 2 casillas o menos infligiendo daño de rayo. | Lanza un Kunai eléctrico que daña y rebota con los enemigos a 2 casillas o menos. |
| ✅ | Raikiri | Activo | Rayo, Físico | 2 PA | 3 - 15 | Single target | 1 | No | Sí | 2 veces por turno | Gasta los puntos de combo | El lanzador ataca al enemigo infligiendo daño de rayo. El daño escala con los puntos de combo. Gasta los puntos de combo. |
| ✅ | Impacto Trueno | Activo | Físico, Rayo | 3 PA | 3 - 4 (3 - 4) | Línea recta de 4 casillas | 1 - 4 | No | Sí | 2 veces en el mismo turno. 1 turno de CD | - | El lanzador se teletransporta en línea recta infligiendo daño de rayo a todo aquel que se le cruce. Esta habilidad se puede utilizar 2 veces en el mismo turno una vez utilizada por primera vez. En caso de no utilizarse en el mismo turno entra automáticamente en CD durante 2 turnos. La segunda vez que se utiliza la habilidad no cuesta PA. |
| ✅ | Desarme | Activo | Ninguno | 2 PA | - | Single target | 1 | No | Sí | | - | El ninja desarma al objetivo enemigo, infligiéndole una reducción de daño del 40% durante 1 turno |
| ✅ | Golpe Mortal | Activo | Físico | 3 PA | 12 - 14 | Single target | 1 | No | Sí | 2 veces por turno | 75% de daño amplificado en caso de que el objetivo enemigo tenga el 50% o menos de su vida máxima. | El ninja lanza un ataque letal que ocasiona daños físicos y amplifica un 75% el daño en caso de que el enemigo objetivo tenga 50% de su vida o menos. |
| ✅ | Golpe de gracia | Activo | Físico | 2 PA | 8 - 10 | Single target | 1 | No | Sí | 2 veces por turno | Ejecuta al 10/15% de su vida. | El ninja lanza un ataque mortal que ocasiona daños físicos. Si la vida del objetivo llega al 10/15% o menos de su vida a causa de esta habilidad, el enemigo muere instantáneamente. |
| ✅ | Bomba de humo | Activo | Ninguno | 2 PA | - | Área 2x2 | 0 - 2 | No | Sí | 1 vez por turno | Hace invisible a todas las entidades dentro del «glifo» | Lanza una bomba de humo que hace invisible a todas las entidades dentro del área. El humo queda en el campo de batalla 1 turno. |
| ✅ | Huida magistral | Activo | Físico, Sangrado | 3 PA | 8 - 12 | Single target | 1 | No | Sí | 1 vez por turno | Si mata al objetivo, el lanzador se vuelve invisible y se da 2 PM | Lanza un ataque mortal que ocasiona daños físicos al enemigo. Si el lanzador ejecuta al enemigo con esta habilidad, el lanzador se vuelve invisible 1 turno y se da 2 PM |

## Decisiones (29-11-2026)
- **Iniciales**: Viscerar, Capa de invisibilidad y Paso Kinkou.
- **Puntos de combo**: máximo 5; se guardan entre turnos y se pierden al acabar el combate (`effects.combo`).
  Viscerar +3 de daño por punto y los gasta; Raikiri 2-4 +2,4 por punto (3 sin combo, 15 con 5) y los gasta;
  Dagazo +1 por punto y **no** los gasta. Concentración da 2 (1 vez por turno); Paso Kinkou da 3.
- **Sangrado** (`effects.bleed`): como el veneno (2 de base, el mayor valor y la mayor duración, 2 turnos) pero escala
  con el % de daño **físico**; sale al empezar el turno de la víctima y no lo frenan armadura ni resistencias.
  Lo aplican las habilidades con «Sangrado» en Elementos: Viscerar, Dagazo, Shuriken, Danza de las hojas y Huida magistral.
- **Invisibilidad** (`effects.invisible`): los enemigos no pueden elegirlo como objetivo (las áreas sí le alcanzan).
  Solo se rompe al hacer daño directo (no por sangrados ni venenos) o al acabarse. Se ve semitransparente.
  Capa: 2 turnos de enemigos y +2 PM al momento. Huida magistral: si mata, 1 turno y +2 PM.
- **Dagazo**: daño físico con escalado de combo + veneno normal (caótico).
- **Paso Kinkou**: sobre una casilla libre (aterriza ahí) o una unidad (aterriza en la casilla libre pegada más cercana).
- **Danza de las hojas**: círculo de 2 alrededor del Ninja, solo enemigos (−20 %/casilla). Devuelve 3 PA una vez por lanzamiento.
- **Kunai voltaico**: rebota a los enemigos a ≤2 casillas del objetivo, máximo 5, cada uno con el 50 % del daño.
- **Impacto Trueno**: teletransporte en línea recta a 1-4 casillas (casilla libre, sin muros en medio) dañando a los
  enemigos que cruza. La 2.ª vez del turno no cuesta PA. Recarga de 2 turnos al acabar el turno, la use 1 o 2 veces.
- **Golpe de gracia**: ejecuta si queda al 15 % o menos (jefes: 10 %).
- **Desarme**: −40 % de daño hasta el próximo turno del Ninja; 1 vez por turno y 2 de recarga.
- **Bomba de humo**: círculo de 2 sobre una casilla a 0-2; los héroes dentro son invisibles hasta el próximo turno
  del Ninja. Los enemigos dentro no se ocultan.

## Equilibrio (29-11-2026, referencia Valkyria ~1,6–2,6 de daño por PA)
Shuriken 12-14 → 5-7 · Golpe mortal 12-14 → 6-8 (+75 % a media vida) · Golpe de gracia 8-10 → 4-6 ·
Huida magistral 8-12 → 5-7 · Danza de las hojas 8-12 → 4-6 · Kunai voltaico 3-7 → 3-5 (rebotes al 50 %) ·
Dagazo 4-6 → 2-4 (+1 por combo, sin gastarlo). Viscerar y Raikiri, como se acordó (sus picos cuestan generar combo:
5 puntos ≈ 2,5 PA). Nombre: «Shurikem» → «Shuriken».

## Mejoras por nivel de las habilidades sin daño (dic. 2026)
- Capa de invisibilidad: nivel 2 recarga 3; nivel 3 da +3 PM.
- Concentración: nivel 2 da +3 de combo; nivel 3, 2 usos por turno.
- Desarme: −40 % → −50 % → −60 % de daño; alcance 2 en el nivel 3.
- Bomba de humo: alcance 3 en el nivel 2; área 3 en el nivel 3.
Números provisionales: se reequilibrarán.
