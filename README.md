# Ahorro Portátil (Qolqe)

**Stellar Hacks: Full Orbit · DoraHacks**

Ahorro y pensión portátil para trabajadores informales de Perú: **un porcentaje de cada cobro se separa solo**, rinde en Blend y **ningún movimiento depende de que alguien nos crea**, porque el saldo se lee del contrato en Stellar y cada operación se firma con la passkey de quien ahorra.

| | |
|---|---|
| App en vivo | [ahorro-portatil.vercel.app](https://ahorro-portatil.vercel.app) |
| Repositorio | [github.com/Ariaserika/ahorro-portatil](https://github.com/Ariaserika/ahorro-portatil) |
| Red | **Stellar testnet** (no hay dinero real) |
| Producto | [PRD](./docs/PRD%20Ahorro%20Portátil%20-%20Ahorro%20y%20Pensión%20Portátil%20para%20Trabajadores%20Informales.md) |

> **Para el jurado:** las cuentas de prueba (usuario demo y administrador), los contratos y las transacciones verificables están en [Evidencia en Stellar Testnet](#evidencia-en-stellar-testnet) y [Cómo ejecutarlo](#cómo-ejecutarlo).

## El mecanismo

Tres reglas, dos roles:

- **Cada cobro se divide solo.** El trabajador registra lo que cobró y elige qué porcentaje separar (5, 10 o 15 %, o un monto fijo; con redondeo o «Día bueno»). El aporte entra al contrato **30 % a Emergencia y 70 % a Futuro**, con una sola firma.
- **Emergencia es inmediata; Futuro se protege.** Emergencia se retira cuando se quiera. Futuro se solicita, espera **24 horas** (se puede cancelar) y se completa con una segunda firma. Hay un **comodín de urgencia** cada 180 días para retirar de Futuro sin esperar. Sin penalidad.
- **El saldo es del contrato, no de una base de datos.** Lo depositado se presta en un pool de **Blend** y crece solo. El saldo se lee directamente del contrato y cada movimiento enlaza a su transacción en la red.

| Rol | Qué hace |
|---|---|
| **Trabajador** | Se registra con correo y contraseña, crea su cuenta Stellar con **huella o Face ID** (passkey, sin frase semilla) y firma cada aporte y retiro. Nunca maneja una wallet. |
| **Administrador** | Consulta usuarios, transacciones, analítica y auditoría; puede suspender el *acceso a la app*. **No puede mover fondos**: el contrato no tiene administrador. |

Este mecanismo no depende del oficio del trabajador. Lo que está calibrado para el piloto es el flujo de **cobros pequeños y variables** (un viaje, un delivery, una venta).

## Caso real: el que cobra día a día

Según el INEI, **7 de cada 10 trabajadores en Perú tienen empleo informal** (69.8 % entre abril de 2025 y marzo de 2026; 94.5 % en zonas rurales). No aportan a una AFP ni tienen un sueldo fijo, así que un débito automático mensual, como el de un banco, **falla el día en que no hay saldo**. Tampoco tienen historial crediticio que les abra la puerta a un producto de ahorro, y si cambian de trabajo o de app, pierden lo que habían juntado.

El sistema debía ser **portátil y proporcional al cobro**: ahorrar un poco en el momento en que entra el dinero, desde S/ 1, sin exigir ingresos mínimos ni demostrar nada, y que el ahorro acompañe a la persona aunque cambie de trabajo.

## Cómo funciona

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
Lee saldo con RPC (simulación) ◄─────────────────────────────────────────┘
Lee historial (Postgres)       ◄── Neon
```

1. **Alta.** Nombre, correo y contraseña; el navegador crea la passkey y la **cuenta inteligente** de Stellar. El servidor acepta la dirección solo si la transacción de creación existe en la red, la envió nuestra cuenta de comisiones, contiene esa clave pública y devuelve esa dirección.
2. **Aporte.** El trabajador registra un cobro en soles y firma con su passkey. El servidor paga la comisión; el trabajador **no necesita XLM** para operar. Los XLM de prueba llegan solos a su cuenta (1 XLM = S/ 1).
3. **Rendimiento.** El contrato presta lo depositado en un pool de Blend. El saldo crece sin acción del usuario.
4. **Consulta.** El saldo se lee del contrato y se refresca cada 15 s. El historial enlaza cada movimiento con su transacción; se puede descargar en PDF.
5. **Retiro.** Emergencia inmediato; Futuro se solicita, espera 24 horas y se completa con otra firma.
6. **Acompañamiento.** Racha semanal con escudos, objetivo de ahorro con nombre, la mascota **Qoli** que gana trajes según el oficio y el avance, y un **Asesor con IA** que responde con los datos reales de cada usuario.

### Roles, sesión y paneles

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

## Por qué esto no es «otra app de ahorro»

Una app de ahorro tradicional guarda el saldo en una base de datos que controla la empresa: si algo se edita o se pierde, el usuario no tiene forma de probarlo, y retirar depende de que el servicio esté de acuerdo.

Aquí **el dinero vive en un contrato y la autorización la da la passkey del usuario**. El servidor solo paga comisiones y anota un índice del historial; ni siquiera guarda llaves de usuarios, y el contrato no tiene función de administrador que pueda mover un saldo ajeno. Además, la arquitectura separa usabilidad de verificabilidad: el trabajador opera en soles, con huella y sin gas, mientras la contabilidad se verifica por debajo en Stellar.

La cuenta de cada persona es una **cuenta inteligente con passkey** (`smart-account-kit` sobre las cuentas de OpenZeppelin `stellar-accounts` v0.8.0 con verificador WebAuthn), una de las piezas más nuevas del ecosistema Soroban en 2026.

## Límites conocidos

- **No es para dinero real.** `smart-account-kit` y su integración no tienen auditoría independiente. Los XLM de prueba equivalen a soles solo para la demostración (1 XLM = S/ 1); no existe un token en soles en testnet.
- **El pool de prueba rinde cifras irreales.** Casi todo su capital está prestado: demuestra el mecanismo, no es una tasa de referencia. La proyección usa una tasa supuesta editable.
- **Una sola contraparte de rendimiento:** Blend. Si el pool se queda sin liquidez, los retiros esperan.
- **El historial de Neon es un índice**, no la fuente de verdad. El RPC de Stellar solo conserva eventos unos días, por eso el saldo se lee del contrato y no se reconstruye desde eventos.
- **La cuenta de comisiones es finita.** Crear cuentas es previo al registro (sin sesión ni límite por IP) y cada aporte puede pedir una reposición de XLM de prueba (hasta S/ 2 000 por aporte): alguien que abuse podría agotarla. En producción haría falta limitar por IP y por usuario.
- **Verificación de origen de la cuenta con respaldo.** El SDK comprueba el origen de la cuenta contra un indexador público de testnet que a veces responde incompleto. Cuando falla, la app conecta con la dirección y la passkey guardadas en nuestra base. La firma sigue exigiendo la passkey y la red verifica la clave pública, pero con dinero real habría que exigir la verificación completa.
- **Privacidad del Asesor.** Cada pregunta, junto con el primer nombre y un resumen de la cuenta (saldo, meta, racha, escudos y promedio semanal), se envía a la API de Gemini de Google. No se envían correo, DNI, llaves ni contraseñas.
- **El límite de intentos es por correo:** tres errores de cualquiera bloquean ese correo 15 minutos (también la cuenta demo).
- **Las passkeys quedan atadas al dominio:** las creadas en `localhost` no sirven en Vercel. La cuenta se recuerda en el navegador donde se creó.
- **Credenciales públicas.** Las de la demo y el administrador están en este README y valen solo para testnet; conviene cambiarlas después del concurso.
- **Sin probar de extremo a extremo:** el registro con passkey y el aporte firmado se probaron en `localhost`; falta repetirlos en producción con usuarios reales. Retiros, solicitud y cancelación del Futuro y el comodín con passkey, solo con pruebas unitarias del contrato (y, con la cuenta demo, en producción). Vista móvil de las pantallas más nuevas y modo «reducir movimiento», pendientes.

## Seguridad: quién controla cada llave

| Llave | Qué puede hacer | Qué **no** puede hacer | Si se compromete hoy (testnet) |
|---|---|---|---|
| **Passkey del trabajador** (solo en su dispositivo) | Autorizar aportes y retiros **de su cuenta** | Mover el saldo de otra persona | Solo afecta a esa cuenta |
| **Cuenta de comisiones** (`STELLAR_FEE_SECRET`) | Pagar comisiones, crear cuentas inteligentes y reponer XLM de prueba | Autorizar retiros o mover ahorros: el contrato exige la firma del dueño | Podría agotar su propio saldo de comisiones; no toca los ahorros |
| **Cuenta demo** (`DEMO_STELLAR_SECRET`) | Firmar por la sesión de `demo@qolqe.com`, con una lista fija de operaciones y tope de S/ 500 | Operar para cualquier otro usuario | Solo expone una cuenta de pruebas aislada |
| **Administrador de la app** | Ver datos y suspender el *acceso a la app*; todo queda en la auditoría | Mover fondos (el contrato no tiene administrador) ni suspender a otros administradores o a sí mismo | Podría suspender accesos, no tocar el dinero |

**Reglas que garantiza el contrato sin depender del servidor:** `require_auth` del dueño en cada movimiento, rechazo de montos mayores que el saldo, espera de 24 horas para retirar de Futuro (a un segundo de cumplirse aún falla), comodín cada 180 días, y que el pool nunca queme participaciones ajenas.

**Autorización en tres capas:** `proxy.ts` solo redirige a quien no trae cookie; los layouts comprueban el rol; y lo que de verdad protege es que cada consulta (`src/lib/datos/*`) y cada Server Action vuelven a exigir sesión y rol en el servidor. Ninguna función recibe del navegador un id de usuario para datos propios (sin IDOR), y el rol nunca viene del cliente.

## Hoja de ruta

**Siguiente etapa (testnet).**

1. **Probar con usuarios reales.** Repetir en producción el registro con passkey y los retiros, y sesiones con trabajadores informales (conductores, repartidores, comerciantes) con tokens de prueba, publicando los hallazgos.
2. **Cerrar los límites de seguridad.** Límite de creación de cuentas por IP, tope de reposición de XLM por usuario y verificación completa del origen de la cuenta cuando el indexador responda.
3. **Pensión mensual programada y constancia de ahorro.** Un disparador que llame a `deposit_split` cada mes y una consulta pública de constancia para créditos y seguros, sin tocar la contabilidad del contrato. Conexión de una wallet existente (Stellar Wallets Kit).

**Visión de producción (mainnet).** El comprador y aliado natural es una caja municipal o cooperativa de ahorro y crédito que use Qolqe como riel tecnológico, no el trabajador informal. Para llegar ahí faltan: reemplazar el XLM de prueba por un activo real (USDC o una stablecoin en soles mediante un anchor), una rampa fiat por SEP-24, una auditoría externa del contrato y del kit de cuentas, y definir el marco de custodia con una entidad regulada.

## Stack

| Pieza | Elección |
|---|---|
| Web | Next.js 16.5.3 (App Router, Cache Components), React 19.3.1, TypeScript, Tailwind 4.3 |
| Passkey y cuenta inteligente | `smart-account-kit` 0.11.1 (OpenZeppelin stellar-accounts v0.8.0, verificador WebAuthn) |
| Cliente Stellar | `@stellar/stellar-sdk` 17.5 |
| Contrato | Rust, `soroban-sdk` 30.1, Stellar CLI 30.1 |
| Rendimiento | Blend v2, pool `TestnetV2` |
| Datos | Postgres en Neon, Prisma |
| Asesor con IA | Gemini (API REST, `gemini-3.5-flash`) |
| Hosting | Vercel |
| Diseño | Sistema **Índigo Pulso** (tokens claro/oscuro; tokens en [`src/app/globals.css`](src/app/globals.css)) |

Fuera de alcance en esta versión: rampa fiat en mainnet, custodia bancaria, notificaciones push o por WhatsApp, pensión mensual programada.

## Evidencia en Stellar Testnet

| Elemento | Dirección / Hash | Explorador |
|---|---|---|
| Contrato `Ahorro` (Soroban) | `CAS5PMKGT74ILQWZR4744URSCVP3KTTLTTX4EWEIPHIKCYQNNOOMHEDE` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CAS5PMKGT74ILQWZR4744URSCVP3KTTLTTX4EWEIPHIKCYQNNOOMHEDE) |
| Token (XLM de testnet) | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC) |
| Pool de Blend (`TestnetV2`) | `CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF) |
| Cuenta demo | `GBR4BSPZWXEC4RKPDQMCZGIPCGSXKGI46LJNFRP53JRE4G325WG3CUET` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GBR4BSPZWXEC4RKPDQMCZGIPCGSXKGI46LJNFRP53JRE4G325WG3CUET) |
| Despliegue del contrato (wasm `fec4ff55…9f89`, 23 dic 2026) | `d7581200…` | [stellar.expert](https://stellar.expert/explorer/testnet/tx/d7581200aa30d7c4e73cdbc61d40d31c1f6580e493edb079a1be37c110618e65) |

Transacciones reales de la cuenta demo sobre este contrato (los montos están en soles; 1 XLM = S/ 1):

| Operación | Monto | Transacción |
| --- | --- | --- |
| Aporte: cobro de S/ 47 al 10 % con redondeo | S/ 7.70 | [`77dc5c6f…`](https://stellar.expert/explorer/testnet/tx/77dc5c6fc4cbe851603bc4407359e935372cef207f0f6fb4bcb83820a4e3d8de) |
| Retiro de Futuro (tras la espera de 24 h) | S/ 5.00 | [`81377d73…`](https://stellar.expert/explorer/testnet/tx/81377d73e319d5e7efa284bf6cad719ed4f73634b2142b1daa1a1cc12c00b5c8) |
| Retiro de Emergencia | S/ 1.00 | [`863ea4c0…`](https://stellar.expert/explorer/testnet/tx/863ea4c09c3f02aaa74f4ba6c0082065fc6c76d11b696516ad36bbc754769be4) |
| Aporte: cobro de S/ 100 | S/ 20.00 | [`de6ed768…`](https://stellar.expert/explorer/testnet/tx/de6ed768ae6d3c76df771fa87b3a1c906ef524ef93b723783f95dee3310f174b) |
| Aporte: cobro de S/ 30 | S/ 3.00 | [`ed4c53d8…`](https://stellar.expert/explorer/testnet/tx/ed4c53d81dd456585e6f1e7ba921dc3340ae464c7a408ed981a89bc90faf1c5b) |

Cuenta inteligente: WASM `c514d35e…b9e1` y verificador WebAuthn `CC7EKIHQ…OM3F`, publicados por `smart-account-kit` para testnet. En una prueba en vivo, el saldo pasó de 30.000128 a 30.000176 XLM en 20 segundos sin ninguna acción: es el rendimiento de Blend. El contrato anterior (20 dic 2026, `CC2DLAQV…IWGZ`) ya no lo usa la app.

## Cómo ejecutarlo

### Opción 1: Probar en vivo (sin instalar)

Entra a [ahorro-portatil.vercel.app/login](https://ahorro-portatil.vercel.app/login) con las cuentas de prueba:

| Rol | Correo | Contraseña |
|---|---|---|
| Trabajador (demo, sin passkey) | `demo@qolqe.com` | `hoCB3TPlbpqf` |
| Administrador | `hola@qolqe.com` | `SzD1nEBFuQKC` |

La cuenta demo custodia su llave en el servidor (firma por ti, tope de S/ 500 por operación), por eso no pide passkey. Tres intentos fallidos bloquean el correo 15 minutos. El administrador entra a `/admin`.

Flujo recomendado:
1. Entra como **demo** y registra un cobro (por ejemplo S/ 47 al 10 % con redondeo → S/ 7.70 en una sola transacción). Abre «verificar en Stellar» en el historial.
2. Retira de **Emergencia** (inmediato) y **solicita** un retiro de Futuro (queda en espera de 24 horas; se puede cancelar). Prueba el **comodín de urgencia**.
3. Descarga el **historial en PDF**, revisa la **proyección** y el **Armario de Qoli**, y pregunta al **Asesor** (burbuja flotante).
4. Entra como **administrador** para ver usuarios, transacciones, analítica y auditoría.
5. Para probar la passkey: [crea tu propia cuenta](https://ahorro-portatil.vercel.app/register). Acepta las **dos** confirmaciones con huella, Face ID o PIN; los XLM de prueba llegan solos.

### Opción 2: Ejecutar en local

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

Abre http://localhost:3000 (usa `localhost`, no una IP: las passkeys están atadas al dominio). Crea una cuenta en `/register` o entra con la demo del paso 4. La app usa el contrato ya desplegado en testnet; no hace falta desplegar nada.

#### Variables de entorno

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

#### Comandos

| Comando | Qué hace |
| --- | --- |
| `pnpm dev` | Inicia la demo en http://localhost:3000 |
| `pnpm test` | Reglas de dinero, racha, límite de intentos y verificación WebAuthn (37 pruebas) |
| `pnpm lint` | ESLint |
| `pnpm build` | Compilación de producción (si se queda sin memoria en Windows: `npx next build --webpack`) |
| `cd contracts/ahorro && cargo test` | 18 pruebas del contrato |

**Crear un administrador** (única vía; ninguna ruta web lo permite):

```sh
# 1. La persona se registra en /register (queda como USER)
# 2. Vista previa
node --env-file=.env.local scripts/crear-admin.mjs correo@ejemplo.com
# 3. Aplicar (requiere DATABASE_URL: solo quien administra el servidor puede)
node --env-file=.env.local scripts/crear-admin.mjs correo@ejemplo.com --si
# Revocar:  ... correo@ejemplo.com --revocar --si   (no deja sin administradores)
```

Queda registrado en `audit_logs` (`ADMIN_GRANTED`) y cierra las sesiones de esa cuenta. También existe `pnpm admin:crear correo@ejemplo.com --si`.

## Referencia técnica

### Contrato `Ahorro`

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

#### Pruebas

```sh
cd contracts/ahorro
cargo test            # 18 pruebas
stellar contract build
```

Cubren: reparto 30/70 y residuo a Futuro, `deposit_split` con redondeo y "Día bueno", retiro inmediato de Emergencia, espera de 24 horas (falla un segundo antes y funciona a las 24 horas exactas), cancelación y nueva solicitud, comodín cada 180 días, rendimiento igual en ambos bolsillos, reparto entre trabajadores que entran en momentos distintos, imposibilidad de retirar lo ajeno, montos inválidos y operaciones sin la firma del dueño. Usan un pool simulado, no el Blend real; la integración real se probó en vivo en testnet (abajo).

### Servidor: qué acepta `enviar.ts`

[`src/app/dashboard/enviar.ts`](src/app/dashboard/enviar.ts) paga las comisiones, así que es estricto:

1. Aportar, retirar, solicitar o cancelar un retiro exigen sesión de trabajador activo y que la cuenta del movimiento sea la suya; además de la firma de la cuenta, que verifica el contrato. Crear una cuenta inteligente se permite sin sesión (es el paso previo al registro).
2. Solo acepta **crear una cuenta inteligente** (con el hash exacto del WASM de la cuenta) o llamar a `aportar`, `deposit_split`, `retirar_emergencia`, `solicitar_retiro`, `cancelar_retiro`, `completar_retiro` o `retiro_urgente` **del contrato de ahorro**. Cualquier otra operación se rechaza; `retirar` ya no existe porque permitiría saltarse la espera de 24 horas. Solicitar y cancelar se envían pero no se anotan como movimientos.
3. Exige **una sola** autorización y rechaza las de tipo "cuenta origen", que usarían la llave del servidor.
4. Simula la transacción y rechaza si la comisión supera 2 XLM.
5. Anota el movimiento (hash, monto, cobro, bolsillo y contrato) en Neon como `PENDING` y lo pasa a `CONFIRMED` o `FAILED` según lo que diga la red. El cobro de un `deposit_split` sale de los argumentos firmados, no de lo que envía el navegador.

### Base de datos (Neon + Prisma)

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

### Estructura del código

```
contracts/ahorro/        Contrato Soroban (lib.rs, test.rs con 18 pruebas y un pool de Blend simulado)
prisma/                  Esquema y migraciones (Neon)
scripts/                 crear-admin, crear-demo, cuenta-comisiones, definir-clave
src/app/(app)/           Pantallas del trabajador: dashboard, savings, transactions, projection, qoli, profile, asesor
src/app/(auth)/          Login y registro
src/app/admin/           Panel de administración (usuarios, transacciones, analítica, auditoría)
src/app/api/             Asesor (Gemini) y PDF del historial
src/app/enviar.ts        Server Action: valida y envía la transacción firmada
src/lib/                 cadena.ts (passkey y lectura de saldos), ahorro.ts (reglas de dinero), sesion.ts, limite.ts, datos/
src/components/          Interfaz: Qoli, tema claro/oscuro, gráficos, tablas
```

## Uso de IA y código previo

- **IA en el producto:** el Asesor usa **Gemini** (Google) para responder con los datos reales de cada usuario; ver *Privacidad del Asesor* en [Límites conocidos](#límites-conocidos).
- **IA en el desarrollo:** se utilizó **Claude** (Claude Code) como asistente de desarrollo: código repetitivo, pruebas, depuración y documentación. La arquitectura, las reglas de dinero y la validación final las definió y verificó el equipo.
- **Componentes de terceros:** [`smart-account-kit`](https://github.com/kalepail/smart-account-kit) y las cuentas inteligentes de OpenZeppelin (`stellar-accounts`), el pool de **Blend** en testnet y las librerías del stack.

## Equipo

| Integrante | GitHub |
|---|---|
| Diego Armando Bejarano Trujillano | [@diegodolu](https://github.com/diegodolu) |
| Erika Arias Bustos | [@Ariaserika](https://github.com/Ariaserika) |
| Jairo Sebastian Ramses Lajo Huanaco | [@jairoxzn](https://github.com/jairoxzn) |
