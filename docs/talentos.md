# Talentos (pasivas para cualquier héroe)

Salen de la hoja del usuario, donde se llamaban «Cartas blancas» (15/12/2026). Se compran una vez en la Tienda de
Esquirlas y valen para todos los héroes. Ocupan los mismos huecos que la pasiva de clase: 1, y un 2.º de pago por clase.

| Talento | Efecto | Precio |
|---|---|---|
| Hiperactivo | +1 PA | 1200 |
| Veloz | +1 PM | 900 |
| Vista aguda | +1 de alcance (solo habilidades de alcance modificable) | 800 |
| Cortocircuito * | Daño de rayo: 10 % de quitar 1 PA | 600 |
| Acaparador | Empiezas con 3 objetos de nivel 1-5, normales o poco comunes | 600 |
| Escalofrío * | Daño de hielo: 10 % de quitar 1 PM | 500 |
| Pirómano | Daño de fuego: 10 % de quemar | 500 |
| Bishusha | +150 de tusi al empezar | 500 |
| Mano de oro | +15 % de tusi de los enemigos, −10 % de daño | 450 |
| Ungüento | Entre salas cura el 5 % de la vida que falta | 450 |
| Amigo del herrero | −25 % en la forja | 400 |
| Manitas | 5 % de que el equipo recibido mejore solo | 400 |

\* Sin nombre en la hoja: se lo pusimos nosotros. Los precios tampoco venían en la hoja.

## Decisiones

- **Escalofrío, Pirómano y Cortocircuito** se tiran en cada golpe directo a un enemigo (en área, uno por enemigo). Valen
  también los golpes de arma con elemento. No saltan con quemaduras, venenos ni otros daños por turno.
- **Escalofrío y la Tramposa**: si el enemigo la pisa en su propio turno, el −1 PM cuenta para el siguiente (`loseMp`).
  El segundo golpe de Invierno gélido (al empezar el turno del enemigo) es daño por turno: no tira Escalofrío.
- **Cortocircuito**: los enemigos no gastan PA, así que cada PA perdido les quita un 25 % de daño en su próximo turno
  (tienen 4). También afecta a la Maldición del Paladín. No se suma a Contagio ni a Desarme.
  Tampoco se acumula: máximo 1 PA por enemigo; si ya le faltan PA, no salta ni se anuncia otra vez.
- **Acaparador**: las 3 piezas son de huecos distintos, van a la mochila y las armas salen de la clase del héroe.
- **Mano de oro** cuenta el tusi de los combates y de las emboscadas, no el de ventas ni el de los demás eventos.
- **Ungüento** cura al salir de cualquier sala, también de tienda, forja o evento. Mínimo 1 PV. A quien cayó no le cura.
- **Manitas** sube un grado de rareza (gratis) al recibir equipo por botín, tienda, eventos o Acaparador. No salta al
  pasarse objetos entre jugadores.

## Iconos

`tiles/icons/talentos/` y las 5 pasivas de clase en `tiles/icons/<clase>/`. Dos hojas 4×4 de imagen a imagen en Meshy
(24 créditos): `01a27b58-0464-77ae-b8e7-3f47ed6ab5ae` y `01a27b59-33d4-7057-b373-4b6199a20465`.
