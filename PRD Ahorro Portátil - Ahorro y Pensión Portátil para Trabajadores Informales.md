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
| Contrato Soroban de ahorro con aportes y retiro | Integración real con una AFP/ONP o el regulador |
| Passkey para alta sin seed phrase (Smart Account Kit) | Pago de pensión vitalicia automatizada |
| Depósito manual simulando el descuento automático de una app de gig-work | Integración real con Didi, Uber o Rappi |
| Rendimiento del ahorro vía DeFindex o Blend | Producto de seguro o garantía estatal |
| Dashboard de saldo y proyección a futuro | App móvil nativa (queda como web/PWA) |

## Flujos de usuario clave

1. Alta: el trabajador se registra con passkey (huella o Face ID), sin crear ni anotar ninguna frase semilla.
2. Aporte: cada vez que cobra (un viaje, una venta), separa un monto fijo o un porcentaje que se deposita en su cuenta de ahorro.
3. Rendimiento: el saldo acumulado genera interés a través de un protocolo DeFi (DeFindex o Blend) mientras no lo retira.
4. Consulta: en cualquier momento ve su saldo, su historial de aportes y la proyección de cuánto tendría ahorrado a una fecha futura.
5. Retiro: puede retirar libremente (ahorro) o, en una versión más madura, programar un retiro mensual a partir de cierta edad (pensión).

## Arquitectura técnica

- Contrato Soroban (Rust SDK 30.0.0) que lleva el saldo de cada trabajador y las reglas de aporte y retiro.
- Smart Account Kit y el tutorial Passkey Guestbook para el alta sin seed phrase.
- DeFindex o Blend para que el saldo acumulado genere rendimiento mientras está depositado.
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
| Volatilidad del rendimiento DeFi | Usar protocolos con track record (Blend) y permitir retiro inmediato sin penalidad |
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
