# Ahorro Portátil

Ahorro y pensión portátil para trabajadores informales en Perú, construido sobre **Stellar / Soroban**. El aporte se separa de cada cobro (un viaje, un delivery, una venta), se deposita en un contrato que lo presta en **Blend** para generar rendimiento, y acompaña al trabajador aunque cambie de trabajo o de app.

Proyecto para **Stellar Hacks: Full Orbit** (DoraHacks). El detalle del producto está en el [PRD](./PRD%20Ahorro%20Portátil%20-%20Ahorro%20y%20Pensión%20Portátil%20para%20Trabajadores%20Informales.md).

- App: https://ahorro-portatil.vercel.app
- Red: **Stellar testnet**. No hay dinero real.

> **Estado honesto.** El contrato está desplegado y probado en vivo en testnet. La app web compila y está desplegada, pero el flujo completo con passkey (crear cuenta, aportar y retirar desde el navegador) **todavía no se ha probado de extremo a extremo**. Ver [Estado y limitaciones](#estado-y-limitaciones).

---

## Cómo funciona

1. **Alta.** El trabajador crea su cuenta Stellar con **huella o Face ID** (passkey / WebAuthn). No hay frase semilla, ni correo, ni contraseña: **la cuenta con passkey es la identidad**.
2. **Aporte.** Registra un cobro en soles y elige qué porcentaje separar. Firma con la passkey y el aporte entra al contrato.
3. **Rendimiento.** El contrato presta lo depositado en un pool de **Blend**. El saldo crece solo.
4. **Consulta.** El saldo se lee directamente del contrato (no de una base de datos) y se refresca cada 15 s. El historial enlaza cada movimiento con su transacción.
5. **Retiro.** Libre, sin penalidad.

> Para la demostración, **1 XLM de prueba equivale a S/ 1** (`STROOPS_POR_CENTIMO` en [`src/lib/stellar.ts`](src/lib/stellar.ts)). No existe un token en soles en testnet.

## Roles y paneles

| Panel | Ruta | Quién | Qué hace |
| --- | --- | --- | --- |
| **Panel de usuario** | `/dashboard` | El trabajador | Crear su cuenta con passkey, registrar cobros y ahorrar, retirar, ver su saldo con rendimiento, su historial y una proyección |
| **Panel de administración** | `/admin` | La caja o cooperativa aliada y el auditor | Ver el fondo completo: total con rendimiento, rendimiento generado, cuentas, depósitos frente a la meta del MVP, estado del pool de Blend, saldo de la cuenta que paga comisiones y los últimos movimientos de todas las cuentas con enlace a la cadena |

El panel de administración es **solo de lectura**. El contrato no tiene administrador, así que ningún panel puede mover el dinero de un trabajador; el valor del panel es la transparencia que pide el PRD ("verificar que el fondo existe y genera rendimiento, sin depender de la palabra de nadie").

Acceso a `/admin`: una clave compartida en `ADMIN_CLAVE`. La cookie guarda solo una firma de la clave, es `httpOnly` y dura 8 horas. No hay cuentas de administrador ni roles por usuario; es una protección básica para el MVP.

## Arquitectura

```
Navegador                         Servidor (Next.js / Vercel)          Stellar testnet
─────────                         ───────────────────────────          ───────────────
Passkey (WebAuthn)
 └ smart-account-kit
    firma la autorización  ────►  enviar.ts (Server Action)
    (no la transacción)            ├ valida qué se está pidiendo
                                   ├ arma la tx, simula y la firma    ──► Cuenta inteligente (OpenZeppelin)
                                   │  con la cuenta que paga fees         │ verifica la passkey
                                   ├ espera la confirmación               ▼
                                   └ anota el hash en Neon  ──► Postgres  Contrato Ahorro ──► Pool Blend
Lee saldo con RPC (simulación) ◄─────────────────────────────────────────┘ (get_reserve / get_positions)
Lee historial (historial.ts)   ◄── Postgres
```

Ideas clave:

- **El trabajador firma solo la autorización** de su cuenta con la passkey. **La comisión la paga el servidor** con una cuenta propia, así el trabajador no necesita XLM para operar.
- **La fuente de verdad del saldo es el contrato.** Neon guarda únicamente el historial (y qué cuenta pertenece a qué usuario), y solo escribe un movimiento cuando la red lo confirmó.
- **No hay administrador** en el contrato: nadie puede mover el saldo de otro.

## Stack

| Capa | Tecnología |
| --- | --- |
| Web | Next.js 16.5.3 (App Router, Turbopack, Cache Components), React 19.3.1, TypeScript, Tailwind 4.3 |
| Passkey y cuenta inteligente | `smart-account-kit` 0.11.1 (OpenZeppelin stellar-accounts v0.8.0, verificador WebAuthn) |
| Cliente Stellar | `@stellar/stellar-sdk` 17.5 |
| Contrato | Rust, `soroban-sdk` 30.1, Stellar CLI 30.1 |
| Rendimiento | Blend v2, pool `TestnetV2` |
| Datos | Postgres en Neon (`@neondatabase/serverless`) |
| Hosting | Vercel |
| Diseño | Sistema **Índigo Pulso** (tokens claro/oscuro, Afacad Flux, Instrument Sans, Spline Sans Mono, Material Symbols). Los tokens están en [`src/app/globals.css`](src/app/globals.css) y se exponen a Tailwind 4 con `@theme` |

## Estructura

```
contracts/ahorro/        Contrato Soroban
  src/lib.rs               aportar · retirar · saldo · participaciones
  src/test.rs              6 pruebas con un pool de Blend simulado
  wasm/blend_pool.wasm     WASM del pool, solo para generar el cliente tipado
db/schema.sql            Tablas movimientos y cuentas
scripts/
  migrar.mjs               Aplica db/schema.sql
  cuenta-comisiones.mjs    Crea y fondea la cuenta que paga fees (testnet)
src/
  app/page.tsx             Portada
  app/admin/               Panel de administración (acceso con clave, solo lectura)
  app/dashboard/
    page.tsx               Página del panel
    panel.tsx              Interfaz: cuenta, aportar, retirar, saldo, proyección
    enviar.ts              Server Action: enviar la tx firmada y anotar el hash
    historial.ts           Server Action: historial de una cuenta
  lib/
    stellar.ts             Direcciones y constantes de testnet
    cadena.ts              Passkey, cliente del contrato y lectura de saldos
    db.ts                  Consultas a Neon (historial por cuenta, resumen de admin)
    admin.ts               Lecturas de la cadena para el panel de administración
    admin-sesion.ts        Clave y cookie del panel de administración
    ahorro.ts              Reglas de dinero y proyección (con pruebas)
```

## Contrato `Ahorro`

Código: [`contracts/ahorro/src/lib.rs`](contracts/ahorro/src/lib.rs). Se inicializa con `__constructor(token, pool)`.

| Función | Qué hace |
| --- | --- |
| `aportar(trabajador, monto) → saldo` | Mueve el token del trabajador al contrato y lo deposita en Blend. Registra las participaciones recibidas |
| `retirar(trabajador, monto) → saldo` | Retira de Blend directo a la cuenta del trabajador |
| `saldo(trabajador)` | Lectura pública. Participaciones × valor actual de cada una, o sea **con rendimiento** |
| `participaciones(trabajador)` | Lectura pública. Participaciones (b-tokens) del trabajador |

**Contabilidad.** El contrato tiene una sola posición en el pool. Cada trabajador es dueño de *participaciones* (b-tokens de Blend). Su saldo es `participaciones × b_rate / 10¹²`, y `b_rate` solo sube con el interés, así que el rendimiento se reparte sin recorrer cuentas.

**Garantías y protecciones**

- `trabajador.require_auth()` en `aportar` y `retirar`: solo el dueño mueve su saldo.
- `retirar` rechaza montos mayores que el saldo, y además revierte la operación si el pool quemara más participaciones de las que tiene el trabajador (por redondeo). Nunca se toca lo de otro.
- Para que Blend tome el token, el contrato autoriza **solo** esa transferencia (`authorize_as_current_contract`).
- Errores tipados: `MontoInvalido`, `SaldoInsuficiente`, `DepositoMuyPequeno`.
- Eventos `Aporte` y `Retiro` con el trabajador como *topic*.
- Redondeo hacia abajo: un aporte puede perder 1 stroop (0,0000001 XLM).
- Se extiende el TTL del almacenamiento en cada operación (30 → 90 días).

### Pruebas

```sh
cd contracts/ahorro
cargo test            # 6 pruebas
stellar contract build
```

Cubren: aporte y retiro sin rendimiento, crecimiento del saldo con rendimiento, reparto correcto entre dos trabajadores que entran en momentos distintos, imposibilidad de retirar lo ajeno, montos inválidos y retiro sin la firma del dueño. Usan un pool simulado, no el Blend real; la integración real se probó en vivo en testnet (abajo).

## Servidor: qué acepta `enviar.ts`

[`src/app/dashboard/enviar.ts`](src/app/dashboard/enviar.ts) paga las comisiones, así que es estricto:

1. No hay inicio de sesión: la defensa es la lista de operaciones permitidas y que cada una exige una firma válida de la cuenta.
2. Solo acepta **crear una cuenta inteligente** (con el hash exacto del WASM de la cuenta) o llamar a **`aportar` / `retirar` del contrato de ahorro**. Cualquier otra operación se rechaza.
3. Exige **una sola** autorización y rechaza las de tipo "cuenta origen", que usarían la llave del servidor.
4. Simula la transacción y rechaza si la comisión supera 2 XLM.
5. Espera la confirmación y solo entonces anota el movimiento (hash, monto, cobro) en Neon.

## Base de datos

[`db/schema.sql`](db/schema.sql):

| Tabla | Contenido |
| --- | --- |
| `movimientos` | `cuenta` (dirección del contrato del trabajador), `tipo` (aporte/retiro), `monto` y `cobro` en céntimos, `hash` único de la transacción, `creado_en` |

Es un índice de lo que ya está en la cadena, no datos privados. La columna `usuario_id` es de una versión anterior y ya no se usa.

## Variables de entorno

Se definen en `.env.local` (no se sube) y en Vercel. Nunca van valores en el repositorio.

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Conexión de Neon (pooled) |
| `STELLAR_FEE_SECRET` | Llave de la cuenta de testnet que paga las comisiones |
| `ADMIN_CLAVE` | Clave de acceso al panel de administración |

## Correrlo en local

Requisitos: Node 22+, y para el contrato Rust, el target `wasm32v1-none` y Stellar CLI.

```sh
npm install
# crea .env.local con las variables de arriba
node --env-file=.env.local scripts/migrar.mjs        # tablas en Neon
node --env-file=.env.local scripts/cuenta-comisiones.mjs   # una sola vez: crea STELLAR_FEE_SECRET
npm run dev
```

Abre http://localhost:3000 (usa `localhost`, no una IP: las passkeys están atadas al dominio).

| Comando | Qué hace |
| --- | --- |
| `npm test` | Reglas de dinero y proyección (4 pruebas) |
| `npm run lint` | ESLint |
| `npm run build` | Compilación de producción |

## Despliegue en testnet

Contrato (20 dic 2026): [`CC2DLAQV2JYH44TC2M6GHVPWK6JHLKTEREW2ND3UEKOO6D67UXB6IWGZ`](https://lab.stellar.org/r/testnet/contract/CC2DLAQV2JYH44TC2M6GHVPWK6JHLKTEREW2ND3UEKOO6D67UXB6IWGZ)

| Elemento | Valor |
| --- | --- |
| Token | XLM de testnet, `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| Pool de Blend (`TestnetV2`) | `CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF` |
| Despliegue | [`7c845e8a…`](https://stellar.expert/explorer/testnet/tx/7c845e8a72cec3ed286ff007c669fdb2030cd38203a2b417bc7be3a269314b20) |
| Aporte de 5 XLM al pool | [`c566950a…`](https://stellar.expert/explorer/testnet/tx/c566950a3961f09e686433175d5b0bdd640f8cd1d4c510e099e142c12ba2d948) |
| Retiro de 2 XLM | [`7634c7cb…`](https://stellar.expert/explorer/testnet/tx/7634c7cbbb5c6cfeecb4cba32828893762fffa8577ae11ac8feeae570b9458ea) |

En la prueba en vivo, el saldo pasó de 30.000128 a 30.000176 XLM en 20 segundos sin ninguna acción: es el rendimiento de Blend.

Cuenta inteligente: WASM `c514d35e…b9e1` y verificador WebAuthn `CC7EKIHQ…OM3F`, publicados por `smart-account-kit` para testnet.

La versión anterior del contrato, sin rendimiento (`CBH6VTNV…`), ya no se usa.

## Estado y limitaciones

**Hecho**

- Contrato con rendimiento vía Blend, 6 pruebas y verificación en testnet.
- Un solo flujo: cobro en soles → aporte firmado con passkey → contrato → pool.
- Saldo leído del contrato; historial verificable por hash.
- Despliegue en Vercel y base en Neon.

**Sin probar o pendiente**

- Crear cuenta con passkey y aportar/retirar desde el navegador: **código compilado, no probado de extremo a extremo**.
- Consulta pública del saldo de cualquier cuenta, sin necesidad de tener passkey en el navegador.
- Conectar una wallet existente (Stellar Wallets Kit).
- Pensión mensual programada (fuera del alcance del MVP).

**Riesgos conocidos**

- **No es para dinero real.** `smart-account-kit` y su integración no tienen auditoría independiente.
- **El pool de prueba rinde cifras irreales** porque casi todo su capital está prestado. Demuestra el mecanismo; no es una tasa de referencia. La proyección de la pantalla usa una tasa supuesta editable.
- **Una sola contraparte de rendimiento:** Blend. Si el pool se queda sin liquidez, los retiros esperan.
- **El historial de Neon es un índice**, no la fuente de verdad. Además, el RPC de Stellar solo conserva eventos unos días, por eso el saldo se lee del contrato y no se reconstruye desde eventos.
- **La clave del panel de administración es compartida**, sin límite de intentos más allá de una pausa de 0,8 s por intento.
- **Sin inicio de sesión, cualquiera puede pedir crear cuentas** y así gastar la cuenta de comisiones de testnet. No hay límite de uso por ahora.
- La cuenta se recuerda solo en el navegador donde se creó (el SDK depende de un indexador público de testnet que a veces responde incompleto). En otro dispositivo, "Ya tengo una cuenta" puede fallar.
- Las passkeys quedan atadas al dominio: las creadas en `localhost` no sirven en Vercel.
- Tipo de cambio de demostración fijo (1 XLM = S/ 1).
