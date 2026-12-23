# Índigo Pulso — Guía de Estilos y Tokens (Light & Dark)

Sistema de diseño ágil, interactivo y moderno basado en **Índigo Eléctrico**, **Turquesa Vivo** y **Magenta Pulso**, pensado para aplicaciones móviles y web de finanzas personales, metas y gamificación.

---

## 1. Principios de Diseño

- **Fácil de usar:** acciones principales claras con botones tipo píldora (`rounded-full`) y chips de selección rápida.
- **Superficies tonales:** jerarquía visual mediante niveles de superficie (`surface-container-lowest` a `highest`) en lugar de sombras pesadas.
- **Alto contraste en ambos modos:** texto legible sobre fondos claros azulados (`#F9F9FF`) o fondos nocturnos profundos (`#0C141F`).
- **Cifras tabulares:** montos y porcentajes siempre alineados con `font-variant-numeric: tabular-nums` y fuente monoespaciada.

---

## 2. Variables CSS Listas para Copiar (`tokens.css`)

Puedes usar estas variables directamente en CSS puro, React, Next.js o combinadas con Tailwind CSS.

```css
/* =========================================
   ÍNDIGO PULSO — MODO CLARO (DEFAULT)
   ========================================= */
:root {
  /* Marca y Acentos */
  --pulso-primary: #2A14B4;
  --pulso-on-primary: #FFFFFF;
  --pulso-primary-container: #4338CA;
  --pulso-on-primary-container: #C1BEFF;

  --pulso-secondary: #006A61;
  --pulso-on-secondary: #FFFFFF;
  --pulso-secondary-container: #86F2E4;
  --pulso-on-secondary-container: #006F66;

  --pulso-tertiary: #78003C;
  --pulso-on-tertiary: #FFFFFF;
  --pulso-tertiary-container: #A20053;
  --pulso-on-tertiary-container: #FFAEC5;

  --pulso-error: #BA1A1A;
  --pulso-on-error: #FFFFFF;
  --pulso-error-container: #FFDAD6;
  --pulso-on-error-container: #93000A;

  /* Superficies y Fondos */
  --pulso-bg: #F9F9FF;
  --pulso-on-bg: #151C27;
  --pulso-surface-lowest: #FFFFFF;
  --pulso-surface-low: #F0F3FF;
  --pulso-surface: #E7EEFE;
  --pulso-surface-high: #E2E8F8;
  --pulso-surface-highest: #DCE2F3;

  /* Texto y Bordes */
  --pulso-on-surface: #151C27;
  --pulso-on-surface-variant: #464554;
  --pulso-outline: #777586;
  --pulso-outline-variant: #C7C4D7;

  /* Tipografía */
  --font-headline: "Afacad Flux", sans-serif;
  --font-body: "Instrument Sans", sans-serif;
  --font-label: "Instrument Sans", sans-serif;
  --font-mono: "Spline Sans Mono", monospace;

  /* Movimiento */
  --ease-state: cubic-bezier(0.2, 0.8, 0.2, 1);
  --ease-enter: cubic-bezier(0.2, 0, 0, 1);
  --ease-exit: cubic-bezier(0.3, 0, 1, 1);
}

/* =========================================
   ÍNDIGO PULSO — MODO OSCURO (DARK)
   ========================================= */
[data-theme="dark"],
.dark {
  /* Marca y Acentos */
  --pulso-primary: #C3C0FF;
  --pulso-on-primary: #1F00A4;
  --pulso-primary-container: #4338CA;
  --pulso-on-primary-container: #C1BEFF;

  --pulso-secondary: #6BD8CB;
  --pulso-on-secondary: #003732;
  --pulso-secondary-container: #29A195;
  --pulso-on-secondary-container: #001D1A;

  --pulso-tertiary: #FFB1C7;
  --pulso-on-tertiary: #650031;
  --pulso-tertiary-container: #A20053;
  --pulso-on-tertiary-container: #FFAEC5;

  --pulso-error: #FFB4AB;
  --pulso-on-error: #690005;

  /* Superficies y Fondos */
  --pulso-bg: #0C141F;
  --pulso-on-bg: #DCE2F3;
  --pulso-surface-lowest: #070E19;
  --pulso-surface-low: #151C27;
  --pulso-surface: #19202B;
  --pulso-surface-high: #232A36;
  --pulso-surface-highest: #2E3541;

  /* Texto y Bordes */
  --pulso-on-surface: #DCE2F3;
  --pulso-on-surface-variant: #C7C4D7;
  --pulso-outline: #918FA0;
  --pulso-outline-variant: #464554;
}
```

---

## 3. Configuración para Tailwind CSS (`tailwind.config.js`)

Configuración compatible con variables CSS (soporta cambio dinámico entre Light y Dark con `.dark` o `data-theme="dark"`):

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        'pulso-primary': 'var(--pulso-primary)',
        'pulso-on-primary': 'var(--pulso-on-primary)',
        'pulso-primary-container': 'var(--pulso-primary-container)',
        'pulso-on-primary-container': 'var(--pulso-on-primary-container)',
        'pulso-secondary': 'var(--pulso-secondary)',
        'pulso-on-secondary': 'var(--pulso-on-secondary)',
        'pulso-secondary-container': 'var(--pulso-secondary-container)',
        'pulso-on-secondary-container': 'var(--pulso-on-secondary-container)',
        'pulso-tertiary': 'var(--pulso-tertiary)',
        'pulso-on-tertiary': 'var(--pulso-on-tertiary)',
        'pulso-tertiary-container': 'var(--pulso-tertiary-container)',
        'pulso-on-tertiary-container': 'var(--pulso-on-tertiary-container)',
        'pulso-bg': 'var(--pulso-bg)',
        'pulso-surface-lowest': 'var(--pulso-surface-lowest)',
        'pulso-surface-low': 'var(--pulso-surface-low)',
        'pulso-surface': 'var(--pulso-surface)',
        'pulso-surface-high': 'var(--pulso-surface-high)',
        'pulso-surface-highest': 'var(--pulso-surface-highest)',
        'pulso-on-surface': 'var(--pulso-on-surface)',
        'pulso-on-surface-variant': 'var(--pulso-on-surface-variant)',
        'pulso-outline': 'var(--pulso-outline)',
        'pulso-outline-variant': 'var(--pulso-outline-variant)',
      },
      fontFamily: {
        headline: ['"Afacad Flux"', 'sans-serif'],
        body: ['"Instrument Sans"', 'sans-serif'],
        label: ['"Instrument Sans"', 'sans-serif'],
        mono: ['"Spline Sans Mono"', 'monospace'],
      },
      borderRadius: {
        sm: '8px',
        DEFAULT: '12px',
        md: '14px',
        lg: '18px',
        xl: '24px',
        '3xl': '24px',
      },
    },
  },
};
```

---

## 4. Tipografía e Íconos

### Importación en HTML (`<head>`)

```html
<link href="https://fonts.googleapis.com/css2?family=Afacad+Flux:wght@600;700&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;600&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Spline+Sans+Mono:wght@500;600&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block" rel="stylesheet">
```

### Escala Tipográfica

| Rol | Fuente | Tamaño / Alto de línea | Peso | Uso |
| :--- | :--- | :--- | :--- | :--- |
| `display-lg` | Afacad Flux | `42px` / `48px` | `700` | Montos hero en web |
| `display-lg-mobile` | Afacad Flux | `32px` / `38px` | `700` | Saldo principal en móvil (`S/ 400`) |
| `headline-lg` | Afacad Flux | `28px` / `34px` | `700` | Títulos de celebración y pantallas |
| `headline-md` | Afacad Flux | `22px` / `28px` | `600` | Encabezados de sección |
| `title-lg` | Instrument Sans | `18px` / `24px` | `600` | Títulos de tarjeta |
| `body-md` | Instrument Sans | `14px` / `20px` | `400` | Texto descriptivo |
| `label-lg` | Instrument Sans | `14px` / `20px` | `600` | Botones principales |
| `label-sm` | Instrument Sans | `12px` / `16px` | `600` | Chips, badges y tabs |
| `mono-md` | Spline Sans Mono | `15px` / `22px` | `600` | Montos rápidos (`+S/ 10`), porcentajes y APY |

---

## 5. Recetas de Componentes (Clases Tailwind)

### Header Sticky
```html
<header class="sticky top-0 z-30 border-b border-pulso-outline-variant bg-pulso-surface-lowest/95 backdrop-blur-md">
  <div class="mx-auto flex items-center justify-between gap-2 px-4 py-2.5">
    <div class="flex items-center gap-2.5">
      <span class="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-pulso-primary-container text-pulso-on-primary-container">
        <span class="material-symbols-outlined text-[20px]">volunteer_activism</span>
      </span>
      <div class="flex flex-col">
        <span class="font-headline text-[19px] font-bold leading-tight text-pulso-on-surface">Qolqe</span>
        <span class="font-label text-[12px] font-semibold leading-tight text-pulso-on-surface-variant">Subtítulo</span>
      </div>
    </div>
    <span class="inline-flex items-center gap-1.5 rounded-full bg-pulso-tertiary-container px-3 py-1 font-label text-[12px] font-semibold text-pulso-on-tertiary-container">
      3 meses
    </span>
  </div>
</header>
```

### Tarjeta Hero (Escenario Principal)
- **En Light:** `bg-gradient-to-br from-pulso-primary to-pulso-primary-container text-white`
- **En Dark:** `bg-gradient-to-br from-pulso-primary-container to-pulso-surface border border-pulso-outline-variant`

```html
<section class="rounded-3xl bg-gradient-to-br from-pulso-primary-container to-pulso-surface border border-pulso-outline-variant p-4 flex flex-col items-center text-center gap-2.5 shadow-xl shadow-black/30">
  <span class="inline-flex items-center gap-1.5 rounded-full bg-pulso-secondary px-3.5 py-1 font-label text-[12px] font-semibold text-pulso-on-secondary">
    Etapa Órbita
  </span>
  <!-- Contenido / Ilustración -->
</section>
```

### Tarjeta de Meta + Barra de Progreso + Chips + CTA
```html
<section class="rounded-3xl bg-pulso-surface border border-pulso-outline-variant p-4 flex flex-col gap-3">
  <div class="flex items-baseline justify-between">
    <span class="font-headline text-[32px] font-bold font-mono text-pulso-on-surface tabular-nums">S/ 400</span>
    <span class="rounded-full bg-pulso-secondary-container px-3 py-1 font-mono text-[12px] font-semibold text-pulso-on-secondary-container">+6.8% APY</span>
  </div>

  <!-- Barra de progreso -->
  <div class="h-3.5 w-full rounded-full bg-pulso-surface-lowest border border-pulso-outline-variant overflow-hidden">
    <div class="h-full w-1/2 rounded-full bg-gradient-to-r from-pulso-primary to-pulso-secondary"></div>
  </div>

  <!-- Chips de selección rápida -->
  <div class="grid grid-cols-3 gap-2">
    <button class="rounded-full bg-pulso-surface-high py-2 font-mono text-[13px] font-semibold text-pulso-on-surface">+S/ 5</button>
    <button class="rounded-full bg-pulso-primary-container py-2 font-mono text-[13px] font-semibold text-pulso-on-primary-container border border-pulso-primary/50">+S/ 10</button>
    <button class="rounded-full bg-pulso-surface-high py-2 font-mono text-[13px] font-semibold text-pulso-on-surface">+S/ 20</button>
  </div>

  <!-- Botón primario píldora -->
  <button class="inline-flex w-full items-center justify-center gap-2 rounded-full bg-pulso-primary py-3.5 px-6 font-label text-[16px] font-semibold text-pulso-on-primary shadow-lg shadow-pulso-primary/20">
    Ahorrar S/ 10 rápido
  </button>
</section>
```

### Navegación Inferior (5 Pestañas)
```html
<nav class="fixed bottom-0 inset-x-0 z-30 border-t border-pulso-outline-variant bg-pulso-surface-lowest/95 backdrop-blur-md">
  <div class="mx-auto grid grid-cols-5 px-2 py-2">
    <!-- Tab Activo -->
    <a href="#" aria-current="page" class="flex flex-col items-center gap-0.5 py-1 text-pulso-primary">
      <span class="inline-flex h-8 w-12 items-center justify-center rounded-full bg-pulso-primary-container/60">
        <span class="material-symbols-outlined text-[22px]">home</span>
      </span>
      <span class="font-label text-[12px] font-semibold">Inicio</span>
    </a>
    <!-- Tab Inactivo -->
    <a href="#" class="flex flex-col items-center gap-0.5 py-1 text-pulso-on-surface-variant">
      <span class="material-symbols-outlined text-[22px]">checkroom</span>
      <span class="font-label text-[12px]">Qoli</span>
    </a>
  </div>
</nav>
```

---

## 6. Animaciones Útiles

```css
@keyframes qoliFloat {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-6px); }
}

@keyframes qoliTwinkle {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(0.6); opacity: 0.45; }
}

.anim-float {
  animation: qoliFloat 3.2s ease-in-out infinite;
  transform-box: fill-box;
  transform-origin: center;
}

.anim-twinkle {
  animation: qoliTwinkle 2.1s ease-in-out infinite;
  transform-box: fill-box;
  transform-origin: center;
}
```
