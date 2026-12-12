# Actos nuevos: Cementerio → Cripta → Santuario arcano

Propuesta del 10/12/2026 (borrador para revisar con el usuario; nada implementado todavía).
Conceptos de estilo hechos con Meshy desde una captura del tablero: `docs/actos/` (cementerio 1-2, cripta 1-2, arcano 1-2).

## 1. La idea

Tres actos que cuentan un descenso: **el cementerio** de noche (a cielo abierto) → **la cripta** bajo el mausoleo →
**el Santuario arcano**, un plano fuera del mundo hecho de plataformas de piedra que flotan en el vacío estrellado.
Se mantiene la estructura actual: 8, 10 y 12 pisos, un jefe a mitad de acto y otro al final (`ACT_FLOORS`, `bosses`).

| Acto | Pisos | Bioma | Hoy |
|---|---|---|---|
| 1 · Cementerio | 8 | `graveyard` (nuevo) | — |
| 2 · Cripta | 10 | `crypt` (el Acto 1 actual, ampliado) | Acto 1 |
| 3 · Santuario arcano | 12 | `arcane` (nuevo) | — |

La **Jungla** y el **Infierno** se **eliminaron** (10/12/2026, decisión del usuario): biomas, enemigos (babosa, planta,
limo de lava, vampiro, diablillo, súcubo), jefes (Cancerbero, Madre Espora, Demonio de Fuego, Reina Vampira), modelos,
retratos, loseta `hell.png` y sus ambientes de sonido. Se quedan el murciélago (pasa al Cementerio), el Limo colosal
(Cripta) y el Oráculo de Ceniza (será el Oráculo del Vacío).

**Estado provisional** (`actBiomes`, `fauna`, `actBosses` en engine.js): los tres actos usan la cripta, con la fauna y
los jefes que ya existen, hasta que cada acto tenga lo suyo.

## 2. Enemigos con tres habilidades

Cada enemigo normal tendrá:
1. **Ataque**: su golpe de siempre (cuerpo a cuerpo o a distancia, con su elemento).
2. **Habilidad activa** con recarga (como las de `monsterSkills` hoy).
3. **Rasgo pasivo**: siempre activo, le da identidad y obliga a jugarle de otra forma. Se ve en su ficha.

El motor ya tiene una segunda habilidad (`monsterExtraSkills`, la usa la planta) y rasgos numéricos (`monsterTraits`:
resistencias, armadura, robo de vida…). Los pasivos nuevos se añaden ahí. Las variantes de élite (`acorazado`, `veloz`,
`maldito`…) siguen igual, encima de todo esto.

## 3. Acto 1 · Cementerio

**Hecho (11/12/2026):** zombi, necrófago, Gul acorazado, espectro, cuervo, Sepulturero y Plañidera, con modelo de Meshy
(`models/<nombre>/`), habilidad activa, pasivo (visible en la ficha, `monsterPassives`) y un test por mecánica. Decisiones:
Lamento del espectro −1 PM al objetivo y a los pegados; nube de Carne podrida 1 ronda (veneno 2 + piso/4); Festín cura la
mitad del daño; Bandada hasta 4 cuervos; Exhumar cada 3 ciclos desde las tumbas con miasma (si no, junto al jefe); Enterrar
deja 0 PM un turno; +4 de armadura junto a lápida o tumba; Lamento fúnebre −1 PM al grupo cada 2 ciclos; Posesión levanta
como invocación a un zombi, necrófago o esqueleto caído (si no hay, un zombi). Ajustes del 11/12/2026: los enemigos **no** cruzan a sus
aliados: si uno les tapa el camino, rodean por casillas libres hasta donde pueden (antes se quedaban quietos); y buscan a los héroes invisibles (van a donde los vieron por última vez);
*Recomponerse* se descarta: el esqueleto tiene *Huesos tercos* (+6 % de vida al empezar su turno); las casillas de
«líquido» del Cementerio son **tumbas abiertas** (no hay agua); Exhumar cada 5 turnos y solo sin zombis vivos; la sala de la
Plañidera tiene al fondo la entrada del mausoleo con luz **dorada** saliendo de dentro (nada de runas violetas ni paneles planos). El murciélago (modelo
viejo, se rehará) pasa al Acto 2, dentro de la Cripta. Iconos de habilidades enemigas: más adelante.

**Ambiente** (conceptos 1 y 2): noche, niebla baja, luz fría con faroles y velas cálidas. Suelo de **hierba oscura, barro
y caminos de losas rotas** (tileset `graveyard.png`, mismo formato de 12 suelos + 4 bordes). El borde del tablero es una
**verja de hierro con pilares** en vez de muro de ladrillo. Obstáculos: lápidas, cruces, ángel de piedra, árbol seco,
cripta derrumbada, tumba abierta. El final del acto es la entrada del mausoleo (puerta sellada con runas violetas).

**Mecánica propia:** *tumbas abiertas*: casillas que no se pueden pisar pero no tapan la visión; de ellas pueden salir
zombis (jefe, nigromante).

| Enemigo | Papel | Ataque | Activa | Pasivo |
|---|---|---|---|---|
| **Zombi** (nuevo) | cuerpo a cuerpo, lento y duro | Golpe | *Mordisco infecto* (cada 3 t.): daño y **podredumbre**: el héroe recibe la mitad de curación durante 2 turnos | *Carne podrida*: al morir deja 1 turno una nube que envenena a quien la pise |
| **Necrófago** (nuevo) | cuerpo a cuerpo, rápido y frágil | Zarpazo | *Salto al herido* (cada 3 t.): salta junto al héroe con menos vida | *Festín*: se cura al golpear a un héroe por debajo de la mitad de vida |
| **Esqueleto** (Meshy, ya hecho) | cuerpo a cuerpo | Espada | *Golpe de escudo* (ya existe) | *Recomponerse*: la primera vez que muere se levanta al final de la ronda con un 30 % de vida, salvo que un héroe pise sus huesos |
| **Espectro** (nuevo) | a distancia, hielo | Toque helado | *Lamento* (cada 3 t.): −1 PM a los héroes en un área pequeña | *Incorpóreo*: atraviesa obstáculos y unidades; −50 % de daño físico recibido |
| **Murciélago** (Meshy, ya hecho) | volador | Mordisco | *Chillido* (cada 3 t.): −1 PA al objetivo | *Picar y huir* (ya existe) |
| **Cuervo** (nuevo, refuerzo) | a distancia corta | Picotazo | *Bandada* (cada 4 t.): llama a otro cuervo | *Ojos fuera*: sus golpes quitan 1 de alcance un turno |

**Fauna** (`fauna[0]`): cuerpo a cuerpo zombi, necrófago, esqueleto; a distancia espectro; élite **Gul acorazado**
(un necrófago grande con *Festín* y *Salto*); refuerzo cuervo.

**Jefes:**
- Mitad: **El Sepulturero** (nuevo). Pala a dos manos. *Enterrar*: hunde a un héroe en la tierra (no se mueve 1 turno);
  *Exhumar*: levanta 2 zombis de tumbas abiertas; pasivo: más armadura mientras esté junto a una tumba.
- Final: **La Plañidera** (nueva), un espectro enorme ante la puerta del mausoleo. *Lamento fúnebre*: −PM a todo el
  grupo; *Posesión*: controla a un esqueleto o zombi muerto y lo levanta; pasivo *Incorpórea* como el espectro.

## 4. Acto 2 · Cripta

**Hecho (11/12/2026):** modelos de Meshy (`models/<nombre>/`) para arquero esqueleto (con arco aparte), nigromante,
murciélago (rehecho; el de `murcielago5` queda sin uso), calavera, limo, gusano y los dos reyes; el **Rey del Umbral pasa a
ser un espectro** (incorpóreo, como la Plañidera) para no parecerse al Rey Osario. Fauna: esqueleto, limo y murciélago;
arquero esqueleto, calavera y nigromante; élite gusano; refuerzo nigromante. Mecánicas: *Lluvia de huesos* (60 % a los
pegados al objetivo), *Alzar muertos* (esqueleto donde cayó un enemigo, máx. 2), *Vínculo* (+15 % a no-muertos a 2
casillas), *Flotar* (cruza líquidos y trampas), *Dividirse* (2 limos pequeños del 35 % de vida), *Coraza quitinosa* (+2
de armadura), *Chillido* del murciélago (−1 PA; *Picar y huir* pasa a pasivo), *Sello* del Rey del Umbral (cruz que estalla
en su siguiente turno) y *Grito de huesos* del Rey Osario (los esqueletos invocados actúan justo después de él). El
arquero esqueleto tiene *Huesos tercos* (como el esqueleto). Hecho (v279): catacumbas de Meshy, nichos, braseros, trono y fosas de huesos.

**Ambiente** (conceptos 3 y 4): el Acto 1 actual, ampliado. Piedra y ladrillo, **nichos con calaveras** (osario),
sarcófagos con velas, braseros de hierro, charcos, telarañas; sala del trono con mármol, runas violetas, columnas,
estandartes rasgados y lámparas de velas colgantes. Tileset `crypt.png` (ya existe) + uno de mármol para las salas de jefe.

| Enemigo | Papel | Ataque | Activa | Pasivo |
|---|---|---|---|---|
| **Esqueleto** (ya hecho) | cuerpo a cuerpo | Espada | *Golpe de escudo* | *Recomponerse* |
| **Arquero esqueleto** (nuevo) | a distancia | Flecha | *Lluvia de huesos* (cada 3 t.): golpea en cruz | *Recomponerse* |
| **Calavera flotante** (ya existe) | a distancia, magia | Rayo | *Maldición* (ya existe: −1 PA) | *Flotar*: ignora trampas y líquidos |
| **Limo** (ya existe) | cuerpo a cuerpo | Golpe | *Salto viscoso* (ya existe) | *Dividirse*: al morir se parte en dos limos pequeños |
| **Nigromante** (nuevo) | a distancia, caos | Rayo oscuro | *Alzar muertos* (cada 4 t.): levanta un esqueleto donde murió un enemigo | *Vínculo*: los no-muertos a 2 casillas hacen +15 % de daño |
| **Gusano de cripta** (ya existe, élite) | cuerpo a cuerpo | Mordisco | *Excavar* (ya existe) | *Coraza quitinosa*: +2 de armadura |

**Fauna** (`fauna[1]`): cuerpo a cuerpo esqueleto, limo; a distancia arquero esqueleto, calavera; élite gusano de
cripta; refuerzo nigromante.

**Jefes** (ya existen, se mueven de acto):
- Mitad: **Rey del Umbral** (cadena que arrastra) + *Sello*: marca una casilla que estalla el turno siguiente.
- Final: **Rey Osario** en su trono (invoca esqueletos) + *Grito de huesos*: los esqueletos invocados actúan enseguida.

## 5. Acto 3 · Santuario arcano

**Ambiente** (conceptos 5 y 6): plataformas cuadradas de piedra oscura unidas por pasarelas, **flotando en un vacío con
estrellas y nebulosa violeta**; cristales flotantes, arcos rotos, estanterías y libros a la deriva; acentos cian y magenta.
En el render: fondo de estrellas/nebulosa en lugar de negro y bordes de roca colgando bajo las casillas. Tileset
`arcane.png`. El vacío entre plataformas son las casillas «fuera del mapa» que ya existen.

**Mecánica propia:** las plataformas y el vacío (las runas de teletransporte se probaron y se quitaron el 12/12/2026: el usuario no las quiere).

| Enemigo | Papel | Ataque | Activa | Pasivo |
|---|---|---|---|---|
| **Espectro arcano** (nuevo) | cuerpo a cuerpo, magia | Garra | *Parpadeo* (cada 3 t.): se teletransporta junto a un héroe | *Fase*: 25 % de esquivar cada golpe |
| **Ojo del vacío** (nuevo) | a distancia, magia | Rayo | *Mirada paralizante* (cada 3 t.): −2 PM | *Ve lo oculto*: ve a los héroes invisibles (contra el Ninja) |
| **Gólem de cristal** (nuevo, élite) | cuerpo a cuerpo, tanque | Puñetazo | *Estallido de cristal* (cada 3 t.): daño a todo lo pegado a él | *Refracción*: devuelve el 25 % del daño mágico que recibe |
| **Hechicero del vacío** (nuevo) | a distancia, rayo | Misil | *Destierro* (cada 4 t.): teletransporta a un héroe a otra plataforma | *Escudo arcano*: el primer golpe que recibe cada turno hace la mitad |
| **Sombra del vacío** (nueva, refuerzo) | cuerpo a cuerpo, rápida | Desgarro | *Empujón* (cada 3 t.): empuja 2 casillas | *Hija del vacío*: +1 PM si empieza junto al borde |

**Fauna** (`fauna[2]`): cuerpo a cuerpo espectro arcano, sombra; a distancia ojo, hechicero; élite gólem de cristal;
refuerzo sombra.

**Jefes:**
- Mitad: **Oráculo del Vacío** (el Oráculo de Ceniza rehecho, cumple el pendiente del backlog). *Portal*: cambia de sitio
  con un héroe; *Mirada*: rayo en línea que atraviesa; pasivo: los ojos del vacío cercanos atacan dos veces.
- Final: **El Archimago Caído**, en el círculo de invocación. Dos fases: con más de la mitad de vida invoca gólems de
  cristal y lanza *Lluvia de estrellas* (meteoritos marcados un turno antes); con menos, *Colapso*: hace caer casillas al vacío.

**Estado (12/12/2026):** hecho. Bioma `arcane` con plataformas (contorno `platforms`: grietas de vacío cruzadas por
pasarelas), el vacío no tapa la vista, 5 enemigos y 2 jefes con modelos de Meshy
(normales 1,3, gólem 1,65, Oráculo 1,9, Archimago 2,15). Piedra gris clara sobre vacío negro con estrellas, rocas
colgando, pebeteros de llama blanca azulada y ruinas flotando (`models/arcano/`). Detalles que difieren del plan: *Fase*
esquiva uno de cada cuatro golpes (sin azar); *Destierro* manda al héroe a la casilla libre más lejana de sus compañeros;
el Oráculo abre un ojo del vacío cada 4 turnos; la *Lluvia de estrellas* marca la casilla de cada héroe y cae en el
siguiente turno del Archimago (glifo `meteor`); el *Colapso* (cada 2 turnos con menos de la mitad de vida) tira hasta 3
casillas libres del borde sin partir el tablero. Captura: `docs/actos/arcano-mapa-nuevo.jpg`.

## 6. Qué hace falta

| | Motor (engine.js) | Arte |
|---|---|---|
| General | `actBiomes = ['graveyard','crypt','arcane']`; `fauna` y `bosses` por acto; tercera habilidad y pasivos; tests | Iconos de las habilidades enemigas |
| Acto 1 | Tumbas abiertas; podredumbre; *Recomponerse*; *Incorpóreo* | Tileset `graveyard`, verja de borde, lápidas, ángel, árbol seco, farol; Meshy: zombi, necrófago, espectro, cuervo, gul, Sepulturero, Plañidera |
| Acto 2 | *Dividirse*; *Alzar muertos*; mejoras de los dos reyes | Nichos de calaveras, braseros, estandartes, trono; Meshy: arquero esqueleto, nigromante (calavera, limo y gusano siguen siendo procedurales o se rehacen) |
| Acto 3 | *Destierro*; *Refracción*; fases del jefe | Fondo de estrellas/nebulosa, bordes de roca colgando, tileset `arcane`, cristales, arcos; Meshy: espectro arcano, ojo, gólem de cristal, hechicero, sombra, Oráculo, Archimago |

**Orden recomendado:** 1) motor general (biomas, fauna, tercera habilidad) con los enemigos que ya existen, para que el
juego siga funcionando; 2) Acto 1 completo (es el primero que ve todo jugador); 3) Acto 2 (casi todo existe); 4) Acto 3.

## 7. Preguntas abiertas

1. ~~Jungla e Infierno~~: resuelto, se eliminaron (ver §1).
2. ~~Caer al vacío~~: el empuje se para en el borde, como con los muros (10/12/2026).
3. ~~Pasivos visibles~~: se enseñan en la ficha del enemigo al pasar el ratón.
4. ~~Jefe final del Acto 1~~: la Plañidera.
5. ~~Esqueleto en dos actos~~: sí, sale en el Cementerio y en la Cripta.
