# Plan de implementación por funcionalidades

23 dic 2026 · Entrega: 29 dic 2026 · Actualizado: 24 dic 2026

**Estado:** las funcionalidades 1 y 2 ya están integradas en `origin/main`; sus casillas aún no se han revisado una por una. `feat/ui-new-jobs` ya se integró en `main`. La funcionalidad 5 (datos, servidor e interfaz) está implementada, salvo avisar cuánto acercó cada aporte y aplicar su migración en la base real. La funcionalidad 4 sigue siendo una propuesta, sin empezar.

Cubre cinco funcionalidades. Las tres primeras vienen del [PRD](./PRD%20Ahorro%20Portátil%20-%20Ahorro%20y%20Pensión%20Portátil%20para%20Trabajadores%20Informales.md): disparadores por flujo, Doble Bolsillo y bóveda de micro-ahorro. Se suman la racha semanal inteligente y los niveles con objetivo tangible.

## Punto de partida

| Funcionalidad | Qué existe hoy | Qué falta |
| --- | --- | --- |
| 1. Disparadores por flujo | Porcentaje de un cobro (calculado en la app) y monto fijo | `deposit_split` en el contrato, redondeo y "Día bueno" |
| 2. Doble Bolsillo | Un solo saldo con retiro inmediato | Todo: dos balances, espera, cancelación y comodín |
| 3. Bóveda de micro-ahorro | Vault compartido en Blend, reparto proporcional y lectura cada 15 s | Mínimo de S/ 1 en la app y rendimiento por bolsillo |
| 4. Racha semanal | En `feat/ui-new-jobs`: rachas por día, semana y mes, según el oficio; basta 1 aporte por periodo | Exigir 3 aportes por semana, escudos y lecciones |
| 5. Niveles y objetivo | Meta en soles con nombre, tipo y fecha estimada de llegada; cinco etapas de Qoli según el avance | Aplicar la migración en la base real y avisar cuánto acercó cada aporte |

La tabla describe el punto de partida del 23 de diciembre para las funcionalidades 1 a 3, y el del 24 para la 4 y la 5.

## Orden de trabajo

Las funcionalidades 1 y 2 cambian el mismo contrato, que no se puede actualizar una vez desplegado. Por eso se programan juntas y se despliega una sola vez.

1. Contrato: balances de la funcionalidad 2, luego `deposit_split` y retiros, con sus pruebas.
2. Base común: servidor, migración y lectura de saldos.
3. Interfaz: funcionalidades 1, 2 y 3.
4. Despliegue y verificación en testnet.
5. Integrar `feat/ui-new-jobs` en `main`, porque contiene las rachas, las etapas y la mascota.
6. Funcionalidad 5: es la más corta y le da sentido al ahorro desde el primer día.
7. Funcionalidad 4: primero el conteo semanal, luego los escudos y al final las lecciones.

Las funcionalidades 4 y 5 no cambian el contrato ni requieren otro despliegue en testnet.

**Fecha crítica:** para mostrar un retiro real del bolsillo Futuro, hay que solicitarlo a más tardar el 27 de diciembre.

---

## Funcionalidad 1: Disparadores dinámicos por flujo

**Resultado:** al registrar un cobro, el trabajador separa una parte con una sola firma.

### Reglas

| Opción | Regla | Ejemplo con un cobro de S/ 47 |
| --- | --- | --- |
| Porcentaje | 5%, 10% o 15% del cobro | 10% = S/ 4.70 |
| Monto fijo | Lo que escriba el usuario, desde S/ 1 | S/ 5 |
| Redondeo | Lo que falta para el siguiente múltiplo de S/ 10, sumado al porcentaje | S/ 4.70 + S/ 3 = S/ 7.70 |
| Día bueno | Duplica el porcentaje elegido | 20% = S/ 9.40 |

Si el cobro ya es múltiplo de S/ 10, el redondeo suma S/ 0.

### Contrato

- [x] `deposit_split(trabajador, amount, percentage, extra) → saldo`
  - Exige la firma del trabajador.
  - Deposita `amount * percentage / 100 + extra`.
  - Rechaza `amount <= 0`, `extra < 0` y porcentajes fuera de 1 a 100.
- [x] Mantener `aportar(trabajador, monto)` para el monto fijo.
- [x] Llevar la lógica de depósito a una función interna que usen ambas.

La firma del PRD, `deposit_split(amount, percentage)`, se amplía: `trabajador` es necesario para autorizar el depósito, y `extra` permite incluir el redondeo en la misma transacción.

### Servidor

- [x] `src/lib/operaciones.ts`: aceptar `deposit_split` y calcular el aporte con la misma fórmula del contrato.
- [x] `src/app/enviar.ts`: tomar el cobro de los argumentos firmados, no del valor que envía el navegador.

### Interfaz (`src/app/(app)/savings/ahorro.tsx`)

- [x] Renombrar el formulario a "Registrar cobro".
- [x] Porcentajes 5, 10 y 15 (se quita 20).
- [x] Opciones de redondeo y "Día bueno".
- [x] Mostrar el total antes de firmar y su reparto entre bolsillos.
- [x] `src/lib/ahorro.ts`: función de redondeo con pruebas.

### Criterios de aceptación

- [ ] Un cobro de S/ 47 al 10% con redondeo deposita S/ 7.70 en una sola transacción.
- [ ] "Día bueno" con 15% deposita el 30% del cobro.
- [ ] El monto mostrado coincide con el depositado; se admite una diferencia menor a S/ 0.01.

---

## Funcionalidad 2: Doble Bolsillo con fricción inteligente

**Resultado:** el 30% de cada aporte está siempre disponible y el 70% queda protegido por una espera de 24 horas.

### Reglas

- Cada aporte se divide 30% Emergencia y 70% Futuro. El residuo del redondeo va a Futuro.
- Solo puede haber una solicitud de retiro activa. Ese dinero sigue generando rendimiento.
- Pasadas las 24 horas, el usuario vuelve y confirma con su passkey. El contrato no puede ejecutarse solo.
- El comodín se usa una vez cada 180 días. Si hay una solicitud pendiente, la anula.

### Contrato

- [x] Guardar participaciones separadas para Emergencia y Futuro.
- [x] Guardar la solicitud (monto y fecha de disponibilidad) y la fecha del último comodín en almacenamiento persistente.
- [x] Quitar `retirar`, que permitiría saltarse la espera.
- [x] Agregar estas funciones:

| Función | Comportamiento |
| --- | --- |
| `retirar_emergencia(trabajador, monto)` | Paga de inmediato desde Emergencia |
| `solicitar_retiro(trabajador, monto)` | Comprueba el saldo de Futuro e inicia las 24 horas |
| `cancelar_retiro(trabajador)` | Elimina la solicitud |
| `completar_retiro(trabajador, monto)` | Paga si pasó el plazo y el monto coincide con la solicitud |
| `retiro_urgente(trabajador, monto)` | Paga desde Futuro sin espera, si el comodín está disponible |
| `saldos(trabajador)` | Lectura: ambos bolsillos, solicitud y próxima fecha del comodín |

- [x] `saldo(trabajador)` sigue devolviendo el total.
- [x] Errores nuevos: porcentaje inválido, solicitud existente, sin solicitud, espera en curso, monto distinto y comodín no disponible.
- [x] Eventos para solicitud, cancelación y retiro, con el bolsillo de origen.

### Servidor

- [x] `operaciones.ts`: aceptar las cinco funciones que cambian el estado y dejar de aceptar `retirar`.
- [x] `enviar.ts`: anotar como retiro solo lo que mueve dinero. Solicitar y cancelar se envían, pero no se guardan como movimientos.

### Interfaz

- [x] Una tarjeta por bolsillo con su saldo.
- [x] Emergencia: monto y retiro inmediato.
- [x] Futuro: solicitar, cuenta regresiva, cancelar y completar.
- [x] Comodín: disponibilidad, próxima fecha y confirmación que avise que no se recupera hasta dentro de 180 días.
- [x] Explicar la espera de 24 horas antes del primer aporte.
- [x] Corregir los textos que prometen retiro libre e inmediato de todo el saldo.

### Criterios de aceptación

- [ ] Un aporte de S/ 10 deja S/ 3 en Emergencia y S/ 7 en Futuro.
- [ ] Completar un segundo antes de las 24 horas falla; a las 24 horas exactas funciona.
- [ ] Tras cancelar, el dinero sigue en Futuro y se puede crear otra solicitud.
- [ ] Un segundo comodín antes de 180 días falla.
- [ ] Nadie puede solicitar, cancelar ni retirar sin la firma del dueño, ni tocar fondos ajenos.

---

## Funcionalidad 3: Bóveda de micro-ahorro acumulativo

**Resultado:** se puede ahorrar desde S/ 1 y ver crecer el rendimiento.

### Reglas

- El mínimo de S/ 1 se aplica en la app y solo al monto fijo. Aplicarlo a los porcentajes rechazaría, por ejemplo, el 5% de un cobro de S/ 15 (S/ 0.75).
- No hay comisión por frecuencia: el servidor paga la comisión de red.
- El rendimiento se calcula en cada lectura con el valor vigente de Blend. No hace falta un proceso diario.

### Contrato

- [x] Conservar la posición única en Blend y el reparto por participaciones.
- [x] Comprobar que ambos bolsillos rinden en la misma proporción.

### Interfaz

- [x] Validar el mínimo de S/ 1 en monto fijo y agregar S/ 1 a los montos rápidos.
- [x] Mostrar en el dashboard el saldo por bolsillo y el rendimiento total.
- [x] Conservar la actualización automática cada 15 segundos.

### Criterios de aceptación

- [ ] Se puede depositar S/ 1, y S/ 0.99 en monto fijo se rechaza con un mensaje claro.
- [ ] Diez aportes seguidos de S/ 1 suman S/ 10 sin descuentos, salvo el redondeo mínimo de Blend.
- [ ] El saldo crece en pantalla sin recargar la página.

---

## Funcionalidad 4: Racha semanal inteligente

**Resultado:** el trabajador mantiene su racha con 3 aportes por semana, y una mala semana no borra su progreso.

### Reglas

| Tema | Regla |
| --- | --- |
| Semana | De lunes a domingo, hora de Lima |
| Semana cumplida | 3 o más aportes confirmados, de cualquier monto; pueden ser del mismo día |
| Semana en curso | No rompe la racha mientras no termine |
| Semana sin cumplir | Rompe la racha, salvo que se use un escudo |
| Efecto del escudo | Conserva la racha, pero esa semana no suma |
| Cuándo se usa | Lo activa el usuario, para la semana en curso o la inmediatamente anterior |
| Cómo se gana | Uno por cada 4 semanas cumplidas seguidas, o uno por completar una lección |
| Límite | 2 escudos guardados como máximo; cada lección da escudo una sola vez |

Ejemplo: 5 semanas cumplidas, una semana con 1 aporte protegida con escudo y otra cumplida dan una racha de 6.

### Decisiones técnicas

- **Fuente de datos:** los aportes confirmados de la tabla `movimientos`, que guardan el hash de cada transacción. No se leen los eventos del contrato porque el RPC de Stellar solo los conserva unos días.
- **Dónde se calcula:** en el servidor. Si el escudo se controlara en el navegador, cualquiera podría otorgárselo.
- **Base de datos:** Neon con Prisma, la que usa el proyecto, en lugar de Supabase.
- **Contrato:** sin cambios. Los escudos no son dinero y no van en la cadena.
- **Una sola racha:** la semanal reemplaza a las rachas por día y por mes de los oficios. La diaria castiga justo los días sin ingresos que esta funcionalidad quiere perdonar. Se conservan los logros por número de aportes.

### Datos

- [x] Tabla nueva `escudos`: usuario, origen (`constancia` o `educacion`), referencia, semana protegida (vacía si no se ha usado) y fecha de creación.
- [x] Restricción única por usuario y referencia, para no entregar dos veces el mismo escudo.
- [x] Restricción única por usuario y semana protegida, para no gastar dos escudos en la misma semana.

### Servidor

- [x] `src/lib/qoli.ts`: función pura que reciba los aportes, las semanas protegidas y la fecha, y devuelva la racha, los aportes de esta semana y si la semana anterior se puede proteger.
- [x] `src/lib/datos/usuario.ts`: nueva `rachaYEscudos`, separada de `constanciaUsuario`, con la racha y los escudos disponibles (se mantiene `constanciaUsuario` intacta para no afectar las celebraciones por oficio que ya dependían de ella).
- [x] Entregar el escudo por constancia al llegar a 4, 8, 12… semanas cumplidas seguidas.
- [x] Acción `usarEscudo`: exige sesión, comprueba que haya un escudo y que la semana sea válida, y lo gasta en una sola transacción.
- [x] Acción `completarLeccion`: comprueba la respuesta en el servidor antes de entregar el escudo.

### Interfaz

- [x] Dashboard: racha actual, avance de la semana ("2 de 3 aportes") y escudos disponibles.
- [x] Botón "Usar escudo", con una confirmación que indique qué semana protege.
- [x] Si la semana anterior no se cumplió, avisar hasta cuándo se puede proteger, sin lenguaje de culpa.
- [x] Insignia del encabezado: mostrar la racha semanal.
- [x] Celebración al cumplir la semana y al ganar un escudo, con el modal de `Celebracion` tras un aporte confirmado. Quien decide si se ganó un escudo es el servidor (`leerRacha`).
- [x] Tres lecciones cortas con una pregunta cada una: fondo de emergencia, por qué separar al cobrar y qué es el rendimiento.

### Criterios de aceptación

- [ ] Con 2 aportes la semana no está cumplida; con el tercero, sí.
- [ ] Tres aportes de S/ 1 valen igual que tres de S/ 100.
- [ ] Un aporte pendiente o fallido no cuenta.
- [ ] Un aporte del domingo a las 23:59, hora de Lima, cuenta para esa semana; uno del lunes a las 00:00, para la siguiente.
- [ ] Un escudo conserva la racha sin aumentarla.
- [ ] No se puede usar un escudo sin tenerlo, repetirlo en la misma semana ni proteger una semana más antigua que la anterior.
- [ ] Repetir una lección no entrega otro escudo.

---

## Funcionalidad 5: Niveles y proyección tangible

**Resultado:** el usuario ahorra para algo concreto, como un viaje o un terreno, y ve cuánto le falta para lograrlo.

### Reglas

| Tema | Regla |
| --- | --- |
| Objetivo | Un objetivo activo con tipo, nombre y monto. Ejemplo: Viaje, "Cusco con mi familia", S/ 1,500 |
| Tipos | Viaje, terreno, casa, negocio, estudios u otro |
| Cuándo se pide | Antes del primer aporte. Quien ya tiene cuenta recibe una invitación para completarlo |
| Lo que nunca bloquea | Ver el saldo y retirar |
| Avance | Saldo total de ambos bolsillos, con rendimiento, dividido entre el monto del objetivo |
| Niveles | Las cinco etapas que ya existen: Terrícola (0%), Cadete (25%), Órbita (50%), Estelar (75%) y Qoyllur (100%) |
| Fecha estimada | Lo que falta dividido entre el ahorro neto semanal promedio de las últimas 8 semanas |
| Sin datos suficientes | Con menos de 2 semanas de historial o un promedio de cero o negativo, no se muestra una fecha |

- La fecha estimada no suma rendimiento: el del pool de prueba no es una tasa de referencia.
- Si el usuario retira dinero o sube el monto, el avance y el nivel pueden bajar. La pantalla debe explicarlo.

### Datos

- [x] Agregar a `users` las columnas opcionales `goal_type` y `goal_name`. El monto sigue en `savings_goal`.
- [x] Conservar las metas actuales: quien solo tiene un monto lo mantiene y se le pide ponerle nombre.

### Servidor

- [x] `src/lib/validacion.ts`: ampliar `metaSchema` con el tipo y un nombre de 2 a 60 caracteres.
- [x] `src/app/(app)/acciones.ts`: guardar tipo, nombre y monto juntos.
- [x] `src/lib/ahorro.ts`: función pura que calcule las semanas que faltan, con pruebas.
- [x] `src/lib/datos/usuario.ts`: calcular el ahorro neto semanal promedio con movimientos confirmados del contrato vigente.

### Interfaz

- [x] Formulario de objetivo: tipo con icono, nombre y monto.
- [x] Dashboard: reemplazar "Mi meta de ahorro" por el nombre del objetivo, con su avance, lo que falta y el nivel actual.
- [x] Mensaje tangible: "Ya tienes el 40% de tu viaje a Cusco. A tu ritmo, llegas en marzo de 2027".
- [x] Tras cada aporte, mostrar cuánto acercó al objetivo (puntos ganados, nuevo porcentaje y lo que falta).
- [x] Al llegar al 100%, celebrarlo y ofrecer crear un objetivo nuevo.
- [x] Proyección: usar el nombre del objetivo en "Alcanzas tu meta" y "Te faltarían".

### Criterios de aceptación

- [ ] Un usuario nuevo define su objetivo antes de su primer aporte.
- [ ] Un usuario sin objetivo puede ver su saldo y retirar.
- [ ] Con S/ 600 ahorrados y un objetivo de S/ 1,500, se muestra 40%, faltan S/ 900 y el nivel es Cadete.
- [ ] Con ese saldo y un promedio de S/ 50 por semana, se estiman 18 semanas.
- [ ] Sin historial suficiente se invita a seguir aportando, sin inventar una fecha.
- [ ] Una meta creada antes del cambio conserva su monto.

---

## Base común

- [ ] **Migración:** agregar a `movimientos` las columnas opcionales `bolsillo` y `contrato`. No se borra ni renombra nada.
- [ ] **Migración de las funcionalidades 4 y 5:** crear `escudos` y agregar `goal_type` y `goal_name` a `users`, en una migración aparte y solo con cambios que agregan.
- [ ] **Totales:** filtrar aportes y retiros por el contrato vigente en `src/lib/datos/usuario.ts` y `src/lib/datos/admin.ts`. Si no, los movimientos del contrato anterior falsearían el rendimiento.
- [ ] **Lectura:** adaptar `src/lib/cadena.ts` y `src/lib/use-saldo.ts` a `saldos`.

## Despliegue y verificación

1. [x] Pasan `cargo test`, `pnpm test`, `pnpm lint` y `pnpm build`.
2. [ ] Quienes tengan saldo de prueba lo retiran del contrato actual. Los saldos no se trasladan al nuevo.
3. [x] Desplegar el contrato en testnet:
   - [x] Compilar el wasm optimizado con `stellar contract build` (no basta con `cargo test`).
   - [x] Desplegar con la cuenta de despliegue, pasando al constructor `token` (XLM nativo) y `pool` (el pool de Blend en testnet). Confirmar y anotar ambas direcciones antes de ejecutar.
   - [x] Anotar la dirección del contrato nuevo y el hash de la transacción de despliegue (se necesitan para el paso 8).
   - [x] Comprobar con una lectura (`saldo`, `saldos`) que el contrato responde y que su especificación incluye las funciones nuevas (`deposit_split`, etc.).
   - [x] Ajustar los tipos de `src/lib/cadena.ts` si la firma desplegada difiere de lo escrito a mano.
4. [x] Aplicar la migración con `pnpm db:migrar`.
5. [x] Cambiar `contratoAhorro` en `src/lib/stellar.ts` y desplegar la web.
   - Hacer los pasos 3 a 5 seguidos: mientras la web apunte al contrato anterior, "Registrar cobro" y los retiros nuevos fallan.
   - Cada aporte renueva el TTL del contrato (`guardar`); si pasan semanas sin uso en testnet, extenderlo antes de la demostración.
6. [x] Probar en el navegador: se hizo con la cuenta demo custodial (sin passkey): login con contraseña, aporte con redondeo (S/ 7.70 en una transacción), retiro de Emergencia y solicitud de Futuro. Sin probar con passkey: cancelación y comodín.
7. [ ] Solicitud de S/ 5.00 de Futuro creada el 26 de diciembre con la cuenta demo; completarla a partir del **27 de diciembre a las 21:58 (hora de Lima)**.
8. [ ] Actualizar el README y el PRD con las funciones, la dirección y los hashes nuevos.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El flujo con passkey no se ha probado de extremo a extremo | Probarlo en cuanto el contrato esté en testnet, antes de pulir la interfaz |
| Un error en el contrato obliga a desplegar otro | Completar las pruebas antes de desplegar |
| Blend se queda sin liquidez y demora incluso los retiros de Emergencia | Mostrar un mensaje claro y permitir reintentar; la solicitud no se pierde si el pago falla |
| No alcanza el tiempo | Recortar primero las lecciones, luego los escudos. El conteo de 3 aportes por semana y el objetivo con nombre son lo esencial de las funcionalidades 4 y 5 |
| `feat/ui-new-jobs` se integra tarde y obliga a rehacer trabajo | Integrarla antes de empezar las funcionalidades 4 y 5 |
| La racha no se puede demostrar con pocos días de uso real | Probar el conteo con fechas simuladas y mostrar en la demostración el avance de la semana en curso |
| Alguien hace 3 aportes mínimos solo por la racha | Aceptarlo: la racha premia el hábito, no el monto, y los escudos no tienen valor económico |

## Fuera de alcance

- Webhooks con apps de gig-work.
- Completar automáticamente el retiro a las 24 horas.
- Trasladar saldos del contrato anterior.
- Cambiar el reparto 30/70 por usuario.
- Varios objetivos de ahorro a la vez.
- Notificaciones para recordar la racha.
- Comprar, regalar o transferir escudos.
