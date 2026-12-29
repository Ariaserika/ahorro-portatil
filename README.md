# Ahorro Portátil

Ahorro y pensión portátil para trabajadores informales en Perú, construido sobre **Stellar / Soroban**. El aporte se separa de cada cobro (un viaje, un delivery, una venta), se deposita en un contrato que lo presta en **Blend** para generar rendimiento, y acompaña al trabajador aunque cambie de trabajo o de app.

Proyecto para **Stellar Hacks: Full Orbit** (DoraHacks). El detalle del producto está en el [PRD](./PRD%20Ahorro%20Portátil%20-%20Ahorro%20y%20Pensión%20Portátil%20para%20Trabajadores%20Informales.md).

- App: https://ahorro-portatil.vercel.app
- Red: **Stellar testnet**. No hay dinero real.

> **Para quién y qué resuelve.** Para trabajadores informales peruanos (conductores, repartidores, comerciantes, vendedores ambulantes, oficios, trabajo del hogar): sin sueldo fijo, sin planilla, sin cuenta bancaria ni historial crediticio. Pueden ahorrar un porcentaje de cada cobro, desde S/ 1, sin exigir un ingreso mínimo ni demostrar ingresos.

**Asesor con IA.** Un asistente conversacional (burbuja flotante con Qoli, [`/api/asesor`](src/app/api/asesor/route.ts) y [`src/lib/asesor.ts`](src/lib/asesor.ts)) que responde con los **datos reales de cada usuario**: saldo, meta, racha semanal, escudos y promedio de ahorro por semana. No es un chatbot genérico: sus ejemplos usan la situación de quien pregunta.

> **Estado honesto.** El contrato con doble bolsillo está desplegado en testnet, con 18 pruebas unitarias. La app web está desplegada y se probó en producción, de principio a fin, con la **cuenta demo** (login, cobro con redondeo, retiro de Emergencia, solicitud y cierre del retiro de Futuro tras las 24 horas). El flujo con **passkey** (crear cuenta y firmar un aporte desde el navegador) se probó en `localhost`; falta repetirlo en producción con usuarios reales. Ver [Estado y limitaciones](#estado-y-limitaciones).

## Para el jurado

Todo corre en **Stellar testnet** (sin dinero real). Hay dos formas de probarlo:

### 1. Entrar con la cuenta demo (la más rápida, sin passkey)

| | |
| --- | --- |
| App | https://ahorro-portatil.vercel.app/login |
| Correo | `demo@qolqe.com` |
| Contraseña | `hoCB3TPlbpqf` |

Es una cuenta de testnet aislada cuya llave custodia el servidor: firma por ti con una lista fija de operaciones y un tope de S/ 500 por operación. Se puede probar: cobro con redondeo y «Día bueno», retiro de Emergencia, solicitud de retiro de Futuro (espera de 24 horas, se puede cancelar), comodín de urgencia, historial con PDF, Armario de Qoli, proyección y el Asesor con IA (burbuja flotante). Tres intentos fallidos bloquean el correo 15 minutos.

### Panel de administración

| | |
| --- | --- |
| Entrada | https://ahorro-portatil.vercel.app/login (la misma pantalla) |
| Correo | `hola@qolqe.com` |
| Contraseña | `SzD1nEBFuQKC` |

Al entrar va a `/admin`: usuarios (buscar, filtrar, suspender y reactivar), transacciones (verificar en la red), analítica y auditoría. El administrador **no puede mover fondos de nadie**: el contrato no tiene administrador. Suspender una cuenta solo le quita el acceso a la app.

### 2. Crear tu propia cuenta (passkey)

1. Abre https://ahorro-portatil.vercel.app/register y completa nombre, correo y contraseña.
2. Acepta las **dos** confirmaciones con huella, Face ID o PIN (Windows Hello). Se crea tu cuenta inteligente de Stellar; no hay frase semilla.
3. En **Mi ahorro** ya puedes aportar el monto que quieras: los XLM de prueba llegan solos a tu cuenta (1 XLM = S/ 1), sin pedirlos. Cada operación la firmas con tu passkey.

La passkey queda atada al navegador y al dominio donde se creó.

### Contratos y transacciones en testnet

| Elemento | Valor |
| --- | --- |
| Contrato `Ahorro` (Soroban) | [`CAS5PMKGT74ILQWZR4744URSCVP3KTTLTTX4EWEIPHIKCYQNNOOMHEDE`](https://stellar.expert/explorer/testnet/contract/CAS5PMKGT74ILQWZR4744URSCVP3KTTLTTX4EWEIPHIKCYQNNOOMHEDE) |
| Token (XLM de testnet) | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| Pool de Blend (`TestnetV2`) | `CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF` |
| Cuenta demo (Stellar) | [`GBR4BSPZWXEC4RKPDQMCZGIPCGSXKGI46LJNFRP53JRE4G325WG3CUET`](https://stellar.expert/explorer/testnet/account/GBR4BSPZWXEC4RKPDQMCZGIPCGSXKGI46LJNFRP53JRE4G325WG3CUET) |
| Despliegue del contrato | [`d7581200…`](https://stellar.expert/explorer/testnet/tx/d7581200aa30d7c4e73cdbc61d40d31c1f6580e493edb079a1be37c110618e65) |

Transacciones reales de la cuenta demo sobre este contrato (cada una se puede verificar en Stellar Expert; los montos están en soles, 1 XLM = S/ 1):

| Operación | Monto | Transacción |
| --- | --- | --- |
| Aporte: cobro de S/ 47 al 10 % con redondeo | S/ 7.70 | [`77dc5c6f…`](https://stellar.expert/explorer/testnet/tx/77dc5c6fc4cbe851603bc4407359e935372cef207f0f6fb4bcb83820a4e3d8de) |
| Retiro de Futuro (tras la espera de 24 h) | S/ 5.00 | [`81377d73…`](https://stellar.expert/explorer/testnet/tx/81377d73e319d5e7efa284bf6cad719ed4f73634b2142b1daa1a1cc12c00b5c8) |
| Retiro de Emergencia | S/ 1.00 | [`863ea4c0…`](https://stellar.expert/explorer/testnet/tx/863ea4c09c3f02aaa74f4ba6c0082065fc6c76d11b696516ad36bbc754769be4) |
| Aporte: cobro de S/ 100 | S/ 20.00 | [`de6ed768…`](https://stellar.expert/explorer/testnet/tx/de6ed768ae6d3c76df771fa87b3a1c906ef524ef93b723783f95dee3310f174b) |
| Aporte: cobro de S/ 30 | S/ 3.00 | [`ed4c53d8…`](https://stellar.expert/explorer/testnet/tx/ed4c53d81dd456585e6f1e7ba921dc3340ae464c7a408ed981a89bc90faf1c5b) |

### Correrlo tú mismo

Pasos completos en [Cómo ejecutar](#cómo-ejecutar). El contrato: `cd contracts/ahorro && cargo test` (18 pruebas) y `stellar contract build`. Pruebas de la app: `pnpm test` (37).

### Qué es y qué no es

Qué hace, para quién y cómo funciona está en las secciones siguientes; los límites, en [Estado y limitaciones](#estado-y-limitaciones). Resumen: es un MVP de testnet, **no** para dinero real.

---

## Cómo funciona

1. **Alta.** El trabajador se registra con nombre, correo y contraseña, y crea su cuenta Stellar con **huella o Face ID** (passkey / WebAuthn). No hay frase semilla, no hace falta cuenta bancaria ni DNI (es opcional).
2. **Aporte.** Registra un cobro en soles y elige qué porcentaje separar (con redondeo o «Día bueno»). Firma con la passkey y el aporte entra al contrato, repartido 30 % Emergencia / 70 % Futuro.
3. **Rendimiento.** El contrato presta lo depositado en un pool de **Blend**. El saldo crece solo.
4. **Consulta.** El saldo se lee directamente del contrato (no de una base de datos) y se refresca cada 15 s. El historial enlaza cada movimiento con su transacción.
5. **Retiro.** Emergencia es inmediato; Futuro se solicita y se completa pasadas 24 horas (con un comodín de urgencia cada 180 días). Sin penalidad.

> Para la demostración, **1 XLM de prueba equivale a S/ 1** (`STROOPS_POR_CENTIMO` en [`src/lib/stellar.ts`](src/lib/stellar.ts)). No existe un token en soles en testnet.

## Roles, sesión y paneles

| Rol | Entra a | Qué hace |
| --- | --- | --- |
| **USER** (trabajador) | `/dashboard` `/savings` `/qoli` `/qoli/oficio` `/transactions` `/projection` `/profile` | Resumen con meta, armario de la mascota Qoli (colección de trajes según el oficio, que se desbloquean con el avance de la meta), depositar y retirar contra el contrato Soroban, historial propio, proyección, perfil |
| **ADMIN** | `/admin` `/admin/users` `/admin/transactions` `/admin/analytics` `/admin/audit` | Consola: usuarios (buscar, filtrar, ordenar, suspender/reactivar), transacciones (verificar en la red, ver en Stellar Expert), analítica y auditoría |

Cada rol ve solo lo suyo: un ADMIN que abre `/dashboard` va a `/admin`, y un USER que abre `/admin` va a `/dashboard` (y queda en la auditoría). `/login` y `/register` son públicas.

**Autenticación = correo y contraseña; la passkey firma el dinero.**
1. *Registro* (`/register`): nombre, correo y contraseña; se crea la passkey y la cuenta inteligente en Stellar; luego el navegador firma un reto del servidor. El servidor acepta la dirección Stellar solo si la transacción de creación existe en la red, la envió nuestra cuenta de comisiones, contiene esa clave pública y devuelve esa dirección. Todo registro público es `USER`.
2. *Login* (`/login`): correo y contraseña (scrypt con sal; el servidor compara siempre, exista o no el correo). **Máximo 3 intentos fallidos por correo en 15 minutos**; pasado el límite no entra ni la clave correcta hasta que termine la espera.
3. *Sesión*: token aleatorio en cookie `httpOnly`, `SameSite=Lax`, `Secure` en producción, 7 días. En la base solo está su hash. Se revalida en cada solicitud: suspender una cuenta borra sus sesiones y pierde el acceso en el acto.

**Autorización en tres capas**: `proxy.ts` (solo redirige a quien no trae cookie), layouts, y —lo que de verdad protege— cada consulta (`src/lib/datos/*`) y cada Server Action vuelven a exigir sesión y rol en el servidor. Ninguna función recibe del navegador un id de usuario para datos propios: todo se acota por la sesión (sin IDOR). El rol nunca viene del cliente ni se edita desde la web.

**El administrador no puede mover fondos**: el contrato no tiene administrador y el servidor no guarda ninguna llave de usuarios. Solo puede suspender el *acceso a la app* (los fondos siguen siendo del usuario en el contrato), verificar transacciones y ver datos. No puede suspender a otros administradores ni a sí mismo.

### Crear el primer administrador

Es la única vía; ninguna ruta web lo permite.

```sh
# 1. La persona se registra en /register (queda como USER)
# 2. Vista previa
node --env-file=.env.local scripts/crear-admin.mjs correo@ejemplo.com
# 3. Aplicar (requiere DATABASE_URL: solo quien administra el servidor puede)
node --env-file=.env.local scripts/crear-admin.mjs correo@ejemplo.com --si
# Revocar:  ... correo@ejemplo.com --revocar --si   (no deja sin administradores)
```

Queda registrado en `audit_logs` (`ADMIN_GRANTED`) y cierra las sesiones de esa cuenta. También existe `pnpm admin:crear correo@ejemplo.com --si`.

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

La cuenta de cada trabajador es una **cuenta inteligente de Stellar con passkey**: usamos `smart-account-kit` sobre las cuentas de OpenZeppelin `stellar-accounts` v0.8.0 con verificador WebAuthn, una de las piezas más nuevas del ecosistema Soroban en 2026.

| Capa | Tecnología |
| --- | --- |
| Web | Next.js 16.5.3 (App Router, Turbopack, Cache Components), React 19.3.1, TypeScript, Tailwind 4.3 |
| Passkey y cuenta inteligente | `smart-account-kit` 0.11.1 (OpenZeppelin stellar-accounts v0.8.0, verificador WebAuthn) |
| Cliente Stellar | `@stellar/stellar-sdk` 17.5 |
| Contrato | Rust, `soroban-sdk` 30.1, Stellar CLI 30.1 |
| Rendimiento | Blend v2, pool `TestnetV2` |
| Datos | Postgres en Neon (`@neondatabase/serverless`) |
| Asesor con IA | Gemini (API REST, `gemini-3.5-flash`) |
| Hosting | Vercel |
| Diseño | Sistema **Índigo Pulso** (tokens claro/oscuro, Afacad Flux, Instrument Sans, Spline Sans Mono, Material Symbols). Los tokens están en [`src/app/globals.css`](src/app/globals.css) y se exponen a Tailwind 4 con `@theme` |

## Estructura

```
contracts/ahorro/        Contrato Soroban
  src/lib.rs               aportar · retirar · saldo · participaciones
  src/test.rs              18 pruebas con un pool de Blend simulado
  wasm/blend_pool.wasm     WASM del pool, solo para generar el cliente tipado
prisma/                  Esquema y migraciones (Neon)
scripts/
  crear-admin.mjs          Concede/revoca ADMIN (única vía)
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
| `aportar(trabajador, monto) → saldo` | Monto fijo: mueve el token del trabajador al contrato y lo deposita en Blend. Reparte 30 % a Emergencia y 70 % a Futuro |
| `deposit_split(trabajador, amount, percentage, extra) → saldo` | Disparador por flujo: deposita `amount × percentage / 100 + extra` con una sola firma |
| `retirar_emergencia(trabajador, monto) → saldo` | Retiro inmediato desde Emergencia |
| `solicitar_retiro(trabajador, monto)` | Inicia la espera de 24 horas para retirar del Futuro (una solicitud a la vez) |
| `cancelar_retiro(trabajador)` | Anula la solicitud; el dinero sigue en Futuro |
| `completar_retiro(trabajador, monto) → saldo` | Paga la solicitud pasadas las 24 horas, con la firma del dueño |
| `retiro_urgente(trabajador, monto) → saldo` | Comodín: paga desde Futuro sin espera, una vez cada 180 días |
| `saldos(trabajador)` | Lectura pública: ambos bolsillos, la solicitud y la próxima fecha del comodín, **con rendimiento** |
| `saldo(trabajador)` | Lectura pública: total de ambos bolsillos |

**Base para lo que viene.** `deposit_split` ya deposita «un porcentaje de cada flujo» con una sola firma y `saldos` expone una lectura pública por bolsillo. Eso deja listo el camino para que otro equipo construya encima una **pensión mensual programada** (un disparador que llame a `deposit_split` cada mes) o una **consulta de constancia** para créditos y seguros, sin tocar la contabilidad del contrato.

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
cargo test            # 18 pruebas
stellar contract build
```

Cubren: reparto 30/70 y residuo a Futuro, `deposit_split` con redondeo y "Día bueno", retiro inmediato de Emergencia, espera de 24 horas (falla un segundo antes y funciona a las 24 horas exactas), cancelación y nueva solicitud, comodín cada 180 días, rendimiento igual en ambos bolsillos, reparto entre trabajadores que entran en momentos distintos, imposibilidad de retirar lo ajeno, montos inválidos y operaciones sin la firma del dueño. Usan un pool simulado, no el Blend real; la integración real se probó en vivo en testnet (abajo).

## Servidor: qué acepta `enviar.ts`

[`src/app/dashboard/enviar.ts`](src/app/dashboard/enviar.ts) paga las comisiones, así que es estricto:

1. Aportar, retirar, solicitar o cancelar un retiro exigen sesión de trabajador activo y que la cuenta del movimiento sea la suya; además de la firma de la cuenta, que verifica el contrato. Crear una cuenta inteligente se permite sin sesión (es el paso previo al registro).
2. Solo acepta **crear una cuenta inteligente** (con el hash exacto del WASM de la cuenta) o llamar a `aportar`, `deposit_split`, `retirar_emergencia`, `solicitar_retiro`, `cancelar_retiro`, `completar_retiro` o `retiro_urgente` **del contrato de ahorro**. Cualquier otra operación se rechaza; `retirar` ya no existe porque permitiría saltarse la espera de 24 horas. Solicitar y cancelar se envían pero no se anotan como movimientos.
3. Exige **una sola** autorización y rechaza las de tipo "cuenta origen", que usarían la llave del servidor.
4. Simula la transacción y rechaza si la comisión supera 2 XLM.
5. Anota el movimiento (hash, monto, cobro, bolsillo y contrato) en Neon como `PENDING` y lo pasa a `CONFIRMED` o `FAILED` según lo que diga la red. El cobro de un `deposit_split` sale de los argumentos firmados, no de lo que envía el navegador.

## Base de datos (Neon + Prisma)

Esquema en [`prisma/schema.prisma`](prisma/schema.prisma); migraciones en [`prisma/migrations`](prisma/migrations). Cliente generado en `src/generated/prisma` (no se sube; se crea con `pnpm install`/`pnpm db:generar`).

| Modelo (tabla) | Contenido |
| --- | --- |
| `User` (`users`) | nombre, correo único, DNI único opcional, `role` (ADMIN/USER), dirección Stellar única, `accountStatus` (ACTIVE/SUSPENDED), meta de ahorro |
| `Passkey` (`passkeys`) | credencial WebAuthn: solo la clave **pública** |
| `Session` (`sessions`) | hash del token, vencimiento |
| `AuthChallenge` (`auth_challenges`) | retos de un solo uso |
| `Transaction` (`movimientos`) | la tabla que ya existía + `user_id`, `status` (PENDING/CONFIRMED/FAILED), `network`, `ledger`, `verified_at`. `type` conserva los valores `aporte`/`retiro` |
| `AuditLog` (`audit_logs`) | `actorId` (quien actúa: un admin, o un usuario sin permiso que lo intentó), acción, cuenta afectada, resultado, detalles |

Notas: la migración `0_baseline` describe lo que ya existía (se marcó como aplicada, no se ejecutó); `20261222000000_roles_auth_audit` **solo agrega** (sin DROP ni renombres), por eso la versión anterior sigue funcionando durante el despliegue. Hay `CHECK` extra: DNI de 8 dígitos, correo en minúsculas, meta positiva. La tabla `cuentas` (de Clerk) se deja intacta y sin uso.

```sh
pnpm db:migrar   # prisma migrate deploy (usa conexión directa, sin "-pooler")
pnpm db:estado
```

El historial es un índice de lo que está en la cadena; un movimiento nace `PENDING` y solo pasa a `CONFIRMED` cuando la red lo confirma.

## Cuenta demo

Para probar sin passkey existe una cuenta **demo** (`demo@qolqe.com`) cuya llave custodia el servidor (`DEMO_STELLAR_SECRET`): solo firma para esa sesión, con una lista fija de operaciones y un tope de S/ 500 por operación. Es una cuenta de testnet aislada; **no** hay llaves de usuarios reales en el servidor. Las credenciales para el jurado están en [Para el jurado](#para-el-jurado). Es una cuenta de pruebas sin valor real.

## Cómo ejecutar

La forma más rápida de verlo funcionar es el enlace desplegado (https://ahorro-portatil.vercel.app) con la cuenta demo de [Para el jurado](#para-el-jurado). Para ejecutarlo tú:

**Requisitos:** Node 22+, [pnpm](https://pnpm.io) 11 (`corepack enable`), una base Postgres (la más simple: un proyecto gratuito de [Neon](https://neon.tech)) y conexión a internet (testnet de Stellar). Para tocar el contrato Rust: el target `wasm32v1-none` y Stellar CLI.

```sh
git clone https://github.com/Ariaserika/ahorro-portatil.git
cd ahorro-portatil
pnpm install

# 1. Variables de entorno: copia la plantilla y pon tu DATABASE_URL de Neon
cp .env.example .env.local          # en Windows: copy .env.example .env.local

# 2. Tablas en tu base
pnpm db:migrar

# 3. Cuenta de testnet que paga las comisiones (la fondea Friendbot y escribe STELLAR_FEE_SECRET en .env.local)
node --env-file=.env.local scripts/cuenta-comisiones.mjs

# 4. (Opcional) cuenta demo: crea demo@qolqe.com con una contraseña nueva y su llave en .env.local
node --env-file=.env.local scripts/crear-demo.mjs --si

# 5. Iniciar la demo
pnpm dev
```

Abre http://localhost:3000 (usa `localhost`, no una IP: las passkeys están atadas al dominio). Crea una cuenta en `/register` (pide dos confirmaciones con huella, Face ID o PIN) o entra con la demo del paso 4. Los XLM de prueba se reponen solos. La app usa el contrato ya desplegado en testnet (ver [Contratos y transacciones](#contratos-y-transacciones-en-testnet)); no hace falta desplegar nada.

### Variables de entorno

Plantilla sin valores secretos: [`.env.example`](./.env.example). Se definen en `.env.local` (no se sube) y en Vercel.

| Variable | Obligatoria | Uso |
| --- | --- | --- |
| `DATABASE_URL` | Sí | Conexión Postgres (Neon, pooled) |
| `STELLAR_FEE_SECRET` | Sí | Llave de la cuenta de testnet que paga las comisiones y repone XLM de prueba (la crea el paso 3) |
| `DIRECT_URL` | No | Conexión directa para migraciones. Si falta, se deduce quitando `-pooler` |
| `DEMO_STELLAR_SECRET` | No | Llave de la cuenta demo custodial (la crea el paso 4). Sin ella la demo no firma |
| `GEMINI_API_KEY` | No | Asesor con IA (Gemini). Sin ella el chat dice «no disponible» y el resto funciona. Clave gratuita en https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | No | Modelo de Gemini (por defecto `gemini-3.5-flash`) |
| `APP_ORIGIN` | No | Origen exacto (`https://tu-dominio`) para validar passkeys. Si falta se deduce de los encabezados |

### Comandos

| Comando | Qué hace |
| --- | --- |
| `pnpm dev` | Inicia la demo en http://localhost:3000 |
| `pnpm test` | Reglas de dinero, racha, límite de intentos y verificación WebAuthn (37 pruebas) |
| `pnpm lint` | ESLint |
| `pnpm build` | Compilación de producción (si se queda sin memoria en Windows: `npx next build --webpack`) |
| `cd contracts/ahorro && cargo test` | 18 pruebas del contrato |

## Despliegue en testnet

Contrato con doble bolsillo (23 dic 2026): [`CAS5PMKGT74ILQWZR4744URSCVP3KTTLTTX4EWEIPHIKCYQNNOOMHEDE`](https://lab.stellar.org/r/testnet/contract/CAS5PMKGT74ILQWZR4744URSCVP3KTTLTTX4EWEIPHIKCYQNNOOMHEDE)

El contrato anterior (20 dic 2026, `CC2DLAQV2JYH44TC2M6GHVPWK6JHLKTEREW2ND3UEKOO6D67UXB6IWGZ`) ya no lo usa la app; los saldos no se trasladaron. Las dos últimas filas de la tabla corresponden a ese contrato.

| Elemento | Valor |
| --- | --- |
| Token | XLM de testnet, `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| Pool de Blend (`TestnetV2`) | `CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF` |
| Despliegue (wasm `fec4ff55…9f89`) | [`d7581200…`](https://stellar.expert/explorer/testnet/tx/d7581200aa30d7c4e73cdbc61d40d31c1f6580e493edb079a1be37c110618e65) |
| Despliegue del contrato anterior | [`7c845e8a…`](https://stellar.expert/explorer/testnet/tx/7c845e8a72cec3ed286ff007c669fdb2030cd38203a2b417bc7be3a269314b20) |
| Aporte de 5 XLM al pool (contrato anterior) | [`c566950a…`](https://stellar.expert/explorer/testnet/tx/c566950a3961f09e686433175d5b0bdd640f8cd1d4c510e099e142c12ba2d948) |
| Retiro de 2 XLM (contrato anterior) | [`7634c7cb…`](https://stellar.expert/explorer/testnet/tx/7634c7cbbb5c6cfeecb4cba32828893762fffa8577ae11ac8feeae570b9458ea) |

En la prueba en vivo, el saldo pasó de 30.000128 a 30.000176 XLM en 20 segundos sin ninguna acción: es el rendimiento de Blend.

Cuenta inteligente: WASM `c514d35e…b9e1` y verificador WebAuthn `CC7EKIHQ…OM3F`, publicados por `smart-account-kit` para testnet.

La versión anterior del contrato, sin rendimiento (`CBH6VTNV…`), ya no se usa.

## Estado y limitaciones

**Hecho**

- **Contrato** con rendimiento vía Blend, doble bolsillo (30 % Emergencia / 70 % Futuro con espera de 24 horas y comodín cada 180 días), disparadores por flujo (`deposit_split`, redondeo y «Día bueno») y 18 pruebas, desplegado en testnet.
- **Flujo completo:** cobro en soles → aporte firmado con passkey → contrato → pool, con saldo por bolsillo, saldo leído del contrato e historial verificable por hash.
- **XLM de prueba automáticos:** quien crea una cuenta puede aportar el monto que quiera (hasta S/ 2 000 por aporte); el servidor repone el saldo de prueba desde la cuenta de comisiones.
- **Asesor con IA (Gemini)**, en una burbuja flotante con Qoli, que responde con los datos reales del usuario (saldo, meta, racha, escudos).
- **Cuenta y acceso:** registro con passkey, login con correo y contraseña con límite de 3 intentos por correo cada 15 minutos, roles USER/ADMIN y panel de administración con auditoría.
- **Producto:** home pública con calculadora de ahorro, tema claro/oscuro, historial con descarga en PDF (lista filtrada y comprobante por movimiento), racha semanal con escudos, objetivo de ahorro con nombre, Armario de Qoli y proyección.
- **Despliegue** en Vercel (Neon como base) y README con instrucciones para ejecutar.
- **Probado en producción** con la cuenta demo: cobro con redondeo (S/ 47 al 10 % → S/ 7.70 en una sola transacción), retiro de Emergencia y retiro de Futuro completado tras las 24 horas.
- **Probado en `localhost` con passkey:** crear cuenta, entrar y firmar un aporte.

**Sin probar o pendiente**

- Repetir en producción, con usuarios reales, el registro con passkey y el aporte firmado.
- Retiros, solicitud y cancelación del Futuro y el comodín de 180 días con passkey desde la interfaz: solo con pruebas unitarias del contrato y, con la cuenta demo, en producción.
- Vista móvil de las pantallas más nuevas y el modo «reducir movimiento».
- Consulta pública del saldo de cualquier cuenta, conectar una wallet existente (Stellar Wallets Kit) y la pensión mensual programada (fuera del alcance del MVP).

**Riesgos conocidos**

- **No es para dinero real.** `smart-account-kit` y su integración no tienen auditoría independiente.
- **El pool de prueba rinde cifras irreales** porque casi todo su capital está prestado. Demuestra el mecanismo; no es una tasa de referencia. La proyección usa una tasa supuesta editable.
- **Una sola contraparte de rendimiento:** Blend. Si el pool se queda sin liquidez, los retiros esperan.
- **El historial de Neon es un índice**, no la fuente de verdad. El RPC de Stellar solo conserva eventos unos días, por eso el saldo se lee del contrato y no se reconstruye desde eventos.
- **La cuenta de comisiones es finita.** Crear cuentas es previo al registro (sin sesión ni límite por IP) y cada aporte puede pedir una reposición de XLM de prueba: alguien que abuse podría agotarla. En producción haría falta limitar por IP (Vercel Firewall o similar) y por usuario.
- **Verificación de origen de la cuenta con respaldo.** El SDK comprueba el origen de la cuenta contra un indexador público de testnet que a veces responde incompleto. Cuando falla, la app conecta con la dirección y la passkey guardadas en nuestra base. La firma sigue exigiendo la passkey y la red verifica la clave pública, pero con dinero real habría que exigir la verificación completa.
- **Privacidad del Asesor:** cada pregunta, junto con el primer nombre y un resumen de la cuenta (saldo, meta, racha, escudos y promedio semanal), se envía a la API de Gemini de Google. No se envían correo, DNI, llaves ni contraseñas.
- **El límite de intentos es por correo:** tres errores de cualquiera bloquean ese correo 15 minutos (también la cuenta demo).
- **Credenciales públicas:** las de la demo y el administrador están en este README y valen solo para testnet; conviene cambiarlas después del concurso.
- Las passkeys quedan atadas al dominio: las creadas en `localhost` no sirven en Vercel. Tipo de cambio de demostración fijo (1 XLM = S/ 1).

## Equipo

| Integrante | GitHub |
|---|---|
| Diego Armando Bejarano Trujillano | [@diegodolu](https://github.com/diegodolu) |
| Erika Arias Bustos | [@Ariaserika](https://github.com/Ariaserika) |
| Jairo Sebastian Ramses Lajo Huanaco | [@jairoxzn](https://github.com/jairoxzn) |


