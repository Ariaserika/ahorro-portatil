# Plan de trabajo — Ahorro Portátil / Qolqe (Stellar Hacks: Full Orbit)

**Contexto**: Next.js 16 + Soroban (Rust) + Blend + smart-account-kit (passkeys).
Repo: github.com/Ariaserika/ahorro-portatil
Deadline: 29 dic 2026, 20:00 UTC
Rúbrica (100 pts): Producto funcional 30, Innovación 25, Adecuación al mercado 25, Calidad de código 20.
Objetivo: maximizar puntaje, **no** agregar features nuevas arriesgadas.

## FASE 0 — Diagnóstico (no tocar nada aún, ~15 min)

1. Correr `pnpm install && pnpm build && pnpm lint && pnpm test` desde cero y reportar **todos** los errores/warnings tal cual salen, sin resumir.
2. Correr `cd contracts/ahorro && cargo test` y confirmar que las 18 pruebas siguen pasando contra el contrato desplegado actual (`CAS5PMKGT74ILQWZR4744URSCVP3KTTLTTX4EWEIPHIKCYQNNOOMHEDE`).
3. Abrir `/register` y `/login` en local (`localhost:3000`, no IP — las passkeys están atadas al dominio) y hacer el flujo completo a mano: crear cuenta con passkey → ver que la cuenta inteligente se cree en testnet → hacer un aporte → ver el saldo refrescarse → pedir un retiro de Futuro → cancelarlo → retirar de Emergencia. Anotar en qué paso exacto falla, si falla.

## FASE 1 — Producto funcional, 30 pts (prioridad máxima)

4. Arreglar lo que haya fallado en el paso 3. Esto es lo único que de verdad puede hundir la nota: el README mismo admite que el flujo de passkey "no se ha probado de extremo a extremo".
5. Si `enviar.ts` (`src/app/dashboard/enviar.ts`) rechaza algo inesperado, revisar ahí primero — es donde se valida qué operaciones se aceptan.
6. Verificar que la cuenta que paga comisiones (`STELLAR_FEE_SECRET`, creada con `scripts/cuenta-comisiones.mjs`) tenga balance suficiente en testnet ahora mismo — si se quedó sin fondos, toda la demo se cae en el primer clic.
7. Confirmar que el dominio desplegado en Vercel (`ahorro-portatil.vercel.app`) coincide con `APP_ORIGIN` configurado — un mismatch rompe la verificación de passkey en producción aunque funcione en local.
8. Repetir el flujo completo del paso 3 pero **en producción** (vercel.app), no solo en local. Es el enlace que van a abrir los jueces.

## FASE 2 — Calidad de código, 20 pts

9. Dejar `pnpm build` y `pnpm lint` en cero errores y cero warnings (ya cubierto si Fase 0 salió limpio; si no, arreglarlo aquí).
10. Revisar que no queden `console.log` de depuración, TODOs sueltos, o código comentado en `src/lib/cadena.ts`, `src/app/dashboard/panel.tsx` y `enviar.ts` — un desarrollador externo evaluando "¿confiaría en este código?" lo nota.
11. Confirmar que `.env.local` y cualquier secreto **no** estén trackeados en git (`git status`, revisar `.gitignore`).
12. Actualizar la sección "Estado y limitaciones" del README para que refleje la realidad **después** de arreglar la Fase 1 (si ya probaron el flujo e2e, sacar esa advertencia; si sigue sin probarse por completo, dejarla pero acotada).

## FASE 3 — Innovación, 25 pts

13. En el README, agregar una línea explícita en la sección de Stack mencionando que usan `smart-account-kit` sobre OpenZeppelin `stellar-accounts` v0.8.0 — es tecnología que el propio evento señaló como lo más nuevo del ecosistema 2026, vale la pena nombrarlo sin que el juez tenga que inferirlo del package.json.
14. Agregar un párrafo corto (3-4 líneas) destacando el Asesor con IA (`/asesor`, `src/lib/asesor.ts`) como diferenciador: un asistente conversacional que responde con datos reales del usuario (saldo, racha, meta), no un chatbot genérico. Ponerlo cerca del inicio del README, no enterrado.

## FASE 4 — Adecuación al mercado, 25 pts

15. Verificar que el README deje clarísimo, en las primeras líneas, para quién es (trabajadores informales peruanos) y qué problema resuelve (sin cuenta bancaria, sin historial crediticio) — ya está bien pero confirmar que no se perdió en la edición de otras fases.
16. Agregar una frase sobre extensibilidad: qué función del contrato (`deposit_split`, `saldos`) dejaría listo el camino para que otro equipo construya "pensión mensual programada" encima — responde directo a "¿lo usarían como base para futuras creaciones?".

## FASE 5 — Entrega (último paso, no antes)

17. Confirmar que la sección "Cómo ejecutar" del README tenga el comando exacto, las variables de entorno necesarias, y el enlace directo a producción, actualizado a la versión final del contrato.
18. Hacer commit y push final, y solo entonces enviar el BUIDL en DoraHacks con el repo + enlace directo. Video de demo es opcional — si sobra tiempo después de todo lo anterior, grabarlo; si no, omitirlo sin culpa.

---

**Instrucción final para el agente**: no agregar funciones nuevas (Wallets Kit, pensión programada, etc.) — cualquier cosa que no esté en este plan es riesgo innecesario a dos días del cierre. Priorizar que lo que ya existe funcione de punta a punta sobre agregar algo más.
