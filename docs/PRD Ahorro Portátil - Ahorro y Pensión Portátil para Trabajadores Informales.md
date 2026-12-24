# PRD: Ahorro Portátil - Ahorro y Pensión Portátil para Trabajadores Informales

16 dic 2026 · @Copyter

## Resumen ejecutivo

Qolqe es una billetera de ahorro y pensión portátil para trabajadores informales en Perú, construida sobre Stellar/Soroban. El aporte se descuenta de cada cobro que el trabajador recibe (un viaje, un delivery, una venta), queda en un contrato que genera rendimiento, y lo acompaña aunque cambie de trabajo o de app — a diferencia de una AFP u ONP, que solo captura al empleado formal. Se presenta para Stellar Hacks: Full Orbit (DoraHacks), con entrega el 29 de diciembre de 2026.

## Problema y oportunidad

7 de cada 10 trabajadores en Perú tienen empleo informal (69.8% entre abril de 2025 y marzo de 2026, INEI), y en zonas rurales llega a 94.5%. Entre jóvenes de 14 a 24 años la cifra sube a 84.8%. Ninguno de ellos aporta a una AFP o a la ONP: al salir del sistema formal, su ahorro para la vejez se detiene por completo. El mercado directo es de aproximadamente 12 millones de personas (población ocupada informal).

## Usuarios y personas

| Persona | Rol | Necesidad principal |
| --- | --- | --- |
| Trabajador informal (taxista, repartidor, comerciante) | Ahorrador | Aportar poco a poco sin trámite ni mínimo bancario, sin perder el ahorro al cambiar de trabajo |
| Plataforma de gig-work (delivery, transporte) | Canal de aporte | Integrar un descuento automático opcional en cada pago, como beneficio diferenciador |
| Cooperativa o caja municipal | Aliado financiero | Ofrecer un producto de ahorro regulado sin construir infraestructura blockchain propia |
| Ciudadano o auditor | Lector público | Verificar que el fondo existe y genera rendimiento, sin depender de la palabra de nadie |

## Objetivos y métricas de éxito

| Objetivo | Métrica | Meta para el MVP (29 dic 2026) |
| --- | --- | --- |
| Validar el flujo de ahorro | Depósitos exitosos en testnet | 20 o más |
| Onboarding sin fricción | Tiempo de registro con passkey | Menos de 2 minutos, sin seed phrase |
| Generar confianza | Transparencia del saldo y rendimiento | Consultable públicamente vía RPC, sin backend intermedio |
| Competir bien en el judging | Puntaje estimado sobre 100 | Working product 25+/30, Market fit 20+/25 |

## Alcance del MVP

| Incluido | Fuera de alcance (por ahora) |
| --- | --- |
| Contrato Soroban de ahorro con aportes divididos por cobro (`deposit_split`) y dos bolsillos: Emergencia y Futuro | Integración real con una AFP/ONP o el regulador |
| Passkey para alta sin seed phrase (Smart Account Kit) | Pago de pensión vitalicia automatizada |
| Botón "registrar cobro" que simula el pago de una app de gig-work | Integración real por webhook con Didi, Uber o Rappi |
| Bóveda compartida de micro-ahorro desde S/ 1, con rendimiento vía DeFindex o Blend | Producto de seguro o garantía estatal |
| Dashboard de saldo y proyección a futuro | App móvil nativa (queda como web/PWA) |

## Funcionalidades clave

### 1. Disparadores dinámicos por flujo (`deposit_split`)

- **Problema que resuelve:** un trabajador informal no tiene sueldo fijo, así que un débito automático mensual (como el de un banco tradicional) falla cuando no hay saldo ese día.
- **Para el usuario:** cada vez que cobra (un viaje, una venta, un delivery), la app le ofrece separar un porcentaje (5%, 10% o 15%) o un monto fijo de ese cobro. También puede redondear hacia arriba (si cobra S/ 47, ahorra S/ 3 extra) o tocar el botón rápido "Día bueno" en una jornada de buenos ingresos para aportar más de lo habitual.
- **Técnicamente:** la función `deposit_split(trabajador, amount, percentage, extra)` del contrato Soroban calcula el monto a reservar en el momento del depósito (`amount × percentage / 100 + extra`, donde `extra` es el redondeo) y exige la firma del trabajador. Está desplegada en testnet en `CAS5PMKGT74ILQWZR4744URSCVP3KTTLTTX4EWEIPHIKCYQNNOOMHEDE`. En el MVP se simula con el botón "registrar cobro" dentro de la app; a futuro se conecta por webhook a las apps de gig-work donde el trabajador ya recibe sus pagos.

### 2. Doble Bolsillo con fricción inteligente

- **Problema que resuelve:** si el retiro es demasiado fácil, la persona rompe el ahorro ante el primer antojo; si es imposible, no confía en meter su dinero por miedo a no poder sacarlo en una emergencia real.
- **Para el usuario:** cada aporte se divide automáticamente en dos bolsillos:

| Bolsillo | Parte del aporte | Retiro |
| --- | --- | --- |
| Emergencia | 30% | Inmediato, sin preguntas |
| Futuro | 70% | Se hace efectivo tras una espera de 24 horas, cancelable |

- **Comodín de retiro urgente:** una vez cada 6 meses puede sacar del bolsillo Futuro sin esperar, pensado para emergencias reales y sin penalizar su rendimiento.
- **Técnicamente:** dos balances separados por usuario dentro del mismo contrato. El retiro del bolsillo Futuro usa `ledger.timestamp()` para calcular si ya pasaron 24 horas desde la solicitud, y permite cancelarla mientras corre ese plazo.

### 3. Bóveda de micro-ahorro acumulativo

- **Problema que resuelve:** los productos de ahorro tradicionales (plazos fijos, fondos) piden montos mínimos altos; alguien que gana S/ 30-50 al día no puede entrar ahí.
- **Para el usuario:** empieza a ahorrar desde S/ 1, sin mínimo bancario ni comisión por la frecuencia de sus aportes (así deposite 10 veces al día), y ve crecer el rendimiento acumulado en tiempo real en su dashboard.
- **Técnicamente:** el contrato agrupa los micro-depósitos de todos los usuarios en un vault compartido conectado a un protocolo de rendimiento (Blend o DeFindex), que reparte la ganancia en proporción al saldo de cada quien, actualizada diariamente.

## Flujos de usuario clave

1. Alta: el trabajador se registra con passkey (huella o Face ID), sin crear ni anotar ninguna frase semilla.
2. Aporte: cada vez que cobra (un viaje, una venta), separa un porcentaje (5%, 10% o 15%) o un monto fijo, con opción de redondear o usar "Día bueno". El aporte se reparte solo: 30% al bolsillo Emergencia y 70% al bolsillo Futuro.
3. Rendimiento: el saldo acumulado genera interés a través de un protocolo DeFi (DeFindex o Blend) mientras no lo retira.
4. Consulta: en cualquier momento ve el saldo de cada bolsillo, su historial de aportes y la proyección de cuánto tendría ahorrado a una fecha futura.
5. Objetivo: el usuario debe tener un objetivo de ahorro claro, para que no se sienta abstracto; puede ser, por ejemplo, un viaje o un terreno.

## Arquitectura técnica

- Contrato Soroban (Rust SDK 30.0.0) que lleva los dos balances de cada trabajador (Emergencia y Futuro), la división del aporte (`deposit_split`) y las reglas de retiro: espera de 24 horas, cancelación y comodín cada 6 meses.
- Smart Account Kit y el tutorial Passkey Guestbook para el alta sin seed phrase.
- DeFindex o Blend como destino del vault compartido, para que el saldo acumulado genere rendimiento mientras está depositado.
- Stellar Wallets Kit para conectar el aporte desde una wallet existente cuando el trabajador ya tiene una.
- RPC queryEvents para que el saldo y el historial sean verificables públicamente, sin backend de confianza.
- Frontend en Lovable (React y Supabase), con el mismo patrón usado en Vigía, adaptado a este flujo de ahorro.

## Modelo de negocio y sostenibilidad

- Comprador/aliado real: una caja municipal o cooperativa de ahorro y crédito, que usa Qolqe como el riel tecnológico y aporta su regulación y confianza de marca — no se le vende directo al trabajador informal, que no paga por infraestructura.
- Ingreso: comisión pequeña sobre el rendimiento generado (mucho menor que una AFP), o fee de integración pagado por la plataforma de gig-work que ofrece el beneficio a sus repartidores o conductores.
- Aliado de distribución: una app de delivery o transporte que ya tiene la relación de pago con el trabajador — permite ahorrar sin pedirle que instale nada nuevo.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| El trabajador no confía en dejar su ahorro en una app | Transparencia total vía RPC y alianza con una caja o cooperativa regulada y conocida localmente |
| Volatilidad del rendimiento DeFi | Usar protocolos con track record (Blend) y permitir retiro sin penalidad: inmediato en Emergencia, y en 24 horas o con el comodín en Futuro |
| La espera de 24 horas genera desconfianza | Explicarla antes del primer aporte, mantener el 30% siempre disponible y ofrecer el comodín de retiro urgente |
| Baja adopción si depende de que el trabajador actúe manualmente | Integrar el descuento automático directamente en el flujo de pago de la plataforma de gig-work |
| Regulación de pensiones en Perú | Posicionarlo primero como ahorro, no como pensión formal, mientras se explora una alianza regulatoria |

## Cronograma

*Diagram: De contrato a entrega en 13 dias, antes del 29 de diciembre (cronograma · 4 tramos, entrega 29 dic)*

Dos semanas justas: del 16 al 29 de diciembre de 2026, cuatro tramos de 3-4 días cada uno, terminando en el deadline de Stellar Hacks: Full Orbit.

## Criterios de éxito frente al judging de Full Orbit

| Criterio | Puntos | Cómo lo cumplimos |
| --- | --- | --- |
| Working product | 30 | Contrato de ahorro desplegado y probado en testnet, con tx hashes reales |
| Innovación | 25 | Ahorro portátil entre plataformas de gig-work, algo que ninguna AFP peruana ofrece hoy |
| Market fit | 25 | Cerca de 12 millones de trabajadores informales en Perú sin acceso a pensión |
| Code quality | 20 | Contrato con tests automatizados y README claro de cómo correrlo |
