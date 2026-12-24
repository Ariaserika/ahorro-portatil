# Plan de implementación por funcionalidades

23 dic 2026 · Entrega: 29 dic 2026 · Estado: contrato, servidor, base común e interfaz implementados y desplegados en testnet; pendiente la prueba con passkey y la solicitud real de retiro

Cubre las tres funcionalidades clave del [PRD](./PRD%20Ahorro%20Portátil%20-%20Ahorro%20y%20Pensión%20Portátil%20para%20Trabajadores%20Informales.md): disparadores por flujo, Doble Bolsillo y bóveda de micro-ahorro.

## Punto de partida

| Funcionalidad | Qué existe hoy | Qué falta |
| --- | --- | --- |
| 1. Disparadores por flujo | Porcentaje de un cobro (calculado en la app) y monto fijo | `deposit_split` en el contrato, redondeo y "Día bueno" |
| 2. Doble Bolsillo | Un solo saldo con retiro inmediato | Todo: dos balances, espera, cancelación y comodín |
| 3. Bóveda de micro-ahorro | Vault compartido en Blend, reparto proporcional y lectura cada 15 s | Mínimo de S/ 1 en la app y rendimiento por bolsillo |

## Orden de trabajo

Las funcionalidades 1 y 2 cambian el mismo contrato, que no se puede actualizar una vez desplegado. Por eso se programan juntas y se despliega una sola vez.

1. Contrato: balances de la funcionalidad 2, luego `deposit_split` y retiros, con sus pruebas.
2. Base común: servidor, migración y lectura de saldos.
3. Interfaz: funcionalidades 1, 2 y 3.
4. Despliegue y verificación en testnet.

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

## Base común

- [x] **Migración:** agregar a `movimientos` las columnas opcionales `bolsillo` y `contrato`. No se borra ni renombra nada.
- [x] **Totales:** filtrar aportes y retiros por el contrato vigente en `src/lib/datos/usuario.ts` y `src/lib/datos/admin.ts`. Si no, los movimientos del contrato anterior falsearían el rendimiento.
- [x] **Lectura:** adaptar `src/lib/cadena.ts` y `src/lib/use-saldo.ts` a `saldos`.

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
6. [ ] Probar en el navegador con passkey: registro, aporte, retiro de Emergencia, solicitud, cancelación y comodín.
7. [ ] Crear una solicitud a más tardar el 27 de diciembre y completarla 24 horas después.
8. [ ] Actualizar el README y el PRD con las funciones, la dirección y los hashes nuevos.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El flujo con passkey no se ha probado de extremo a extremo | Probarlo en cuanto el contrato esté en testnet, antes de pulir la interfaz |
| Un error en el contrato obliga a desplegar otro | Completar las pruebas antes de desplegar |
| Blend se queda sin liquidez y demora incluso los retiros de Emergencia | Mostrar un mensaje claro y permitir reintentar; la solicitud no se pierde si el pago falla |
| No alcanza el tiempo | Recortar primero "Día bueno" y el redondeo en la interfaz; `deposit_split` y los bolsillos son prioritarios |

## Fuera de alcance

- Webhooks con apps de gig-work.
- Completar automáticamente el retiro a las 24 horas.
- Trasladar saldos del contrato anterior.
- Cambiar el reparto 30/70 por usuario.
