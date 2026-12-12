# Eventos

Decisiones del usuario (13/12/2026):
- Estilo Slay the Spire: decisiones con coste (vida, tusi, equipo), apuestas, emboscadas y eventos de varios pasos.
- **Nada de +/−PA o PM, ni «enemigos con más vida» o «empezar con menos vida», para el próximo combate.** Los efectos
  son inmediatos o permanentes (`boons`).
- **Ni +1 PA permanente ni olvidar habilidades.**
- Los 17 eventos antiguos se retiraron.
- Se muestran como un libro abierto: ilustración a página completa a la izquierda (`tiles/events/<id>.jpg`, 480×640,
  generadas con Meshy) y texto y opciones a la derecha.

## Cómo funcionan (engine.js, `events`)

- Cada evento es de un acto (`act`: 1 Cementerio, 2 Cripta, 3 Santuario arcano) y no se repite dentro del acto.
- «T» (`eventTusi`) = el tusi de un combate normal en ese piso: las cantidades crecen con la partida.
- El grupo vota; los efectos se aplican a cada jugador.
- Opción con `when(s)`: solo aparece si se cumple (Puerta de cinco cerraduras: una por clase del grupo).
- `apply` devuelve `{step}` (siguiente paso), `{fight,bonus}` (emboscada en el mismo piso, premio extra al ganar,
  `ambushBonus` en `finish`) o nada (fin).
- `pick`: tras votar, cada jugador elige algo suyo (pieza, gema, objeto entre 3 o habilidad entre 3; acción
  `eventPick`). Si se acaba el tiempo, no elige nada (o la primera opción si es obligatoria).

| Acto | Evento (id) | Opciones |
|---|---|---|
| 1 | El sepulturero (`gravedigger`) | −6 vida máx. y elegir habilidad nueva · pagar 2T: curación completa · irse |
| 1 | Tumba sin nombre (`grave`) | escarbar +T (25 % emboscada) → abrir ataúd: raro (50 % emboscada) |
| 1 | Los dados del enterrador (`dice`) | mitad del tusi 50 % ×2 · todo 35 % ×3 · una pieza 50 % sube rareza o se pierde |
| 1 | Saqueadores de tumbas (`robbers`) | luchar (élite, +2T) · peaje 2T · huir −20 % vida |
| 1 | Misa negra (`blackmass`) | ofrendar pieza: +5/10/15/20 % daño · interrumpir (combate, gema) · irse |
| 2 | Sarcófago de plomo (`sarcophagus`) | cetro legendario → trampa: −30 % vida · −3T · devolverlo |
| 2 | Alquimista emparedado (`alchemist`) | T: 50 % devuelve 3T · gema: calidad +1 · irse |
| 2 | Osario (`ossuary`) | transformar una habilidad · ofrendar gema: +4 % crítico · irse |
| 2 | Herrero sin manos (`smith`) | −20 % vida: arma +1 rareza · fundir pieza: 3× su venta + gema · irse |
| 2 | El rey rata (`ratking`) | 2T: elegir raro entre 3 · robar (combate, legendario) · irse |
| 2 | Puerta de cinco cerraduras (`door`) | una opción por clase · derribarla −30 % vida y raro · irse |
| 3 | Tomo estelar (`tome`) | hasta 3 páginas: mejora una habilidad y −4 vida máx. |
| 3 | La balanza de cristal (`scales`) | todo el tusi (mín. 4T): legendario entre 3 · arma → arma legendaria · −10 vida máx.: legendario |
| 3 | Las esferas giratorias (`orbs`) | hasta 5 tiradas de T: 3T / gema / raro / nada / −20 % vida |
| 3 | El guardián del eco (`echo`) | luchar (élite, mejor habilidad a 3/3) · −35 % vida y +4 % crítico · pagar T |

## Ilustraciones (Meshy, texto a imagen `gpt-image-2`, 3:4, 9 créditos cada una, 135 en total)

Prompt: «Illustration for a dark medieval fantasy tactical game event, painted like a moody book illustration. <escena>.
Dark synth mood: cold desaturated shadows with saturated accents, warm ember glow and faint cyan rim light. Painterly,
gritty, atmospheric, no text, no letters, no frame, no gore.» Reducidas a 480×640 JPG (calidad 85).

Tareas: gravedigger 01a26c99-31ae-7471-86eb-b1947b73acb8 · grave 01a26c9a-8ad9-75ce-b216-ab30de8e2921 ·
dice 01a26c9a-8b20-7195-9fb9-073b03996202 · robbers 01a26c9a-8b00-726a-afcb-1c831ca47470 ·
blackmass 01a26c9a-8b26-77fc-aa26-f0e55bc29f34 · sarcophagus 01a26c9a-8b0e-748e-8ccf-b6657d04e668 ·
alchemist 01a26c9a-8b25-7110-a306-54f7891f34f9 · ossuary 01a26c9a-8b10-750d-8699-90b6d178f2b1 ·
smith 01a26c9a-8b4d-72d7-a1d4-f5233ddc5d8b · ratking 01a26c9a-8b5b-761f-b951-c1b24b327a16 ·
door 01a26c9a-8b74-73d7-859d-283d73192d3b · tome 01a26c9a-8b4a-7513-9808-191ce85be093 ·
scales 01a26c9a-8b45-7049-979e-ce71931142fc · orbs 01a26c9a-8b3c-71fd-b464-3537fd339b82 ·
echo 01a26c9a-8b6a-711a-b0f7-1751579b47e7
