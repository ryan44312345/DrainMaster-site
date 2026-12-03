---
name: DrainMaster — /loja
description: Photograph-led demonstration storefront; surface-specific implementation record.
colors:
  page: "#f7fafc"
  panel: "#eaf0f4"
  ink: "#0f1c34"
  muted: "#526779"
  accent: "#57bee6"
  line: "#d2dfe8"
  selected: "#57bee6"
  panel-hover: "#d9e9f2"
  primary-hover: "#203d5f"
  focus: "#226d89"
  selection: "#ffcaaf"
  scrollbar: "#577590"
typography:
  body:
    fontFamily: "Outfit, sans-serif"
    fontSize: "14px"
    lineHeight: 1.5
  headline:
    fontFamily: "Playfair Display, serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-.025em"
  product-title:
    fontFamily: "Playfair Display, serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-.025em"
rounded:
  panel: "14px"
  hero-dialog: "16px"
  shortcut: "12px"
  primary: "9px"
  option: "6px"
spacing:
  gutter: "12px"
  intro: "40px"
  footer: "48px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "#fff"
    rounded: "{rounded.primary}"
    padding: "16px 18px"
    width: "100%"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-primary-added:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.ink}"
  category:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.shortcut}"
    padding: "18px 20px"
---

# Design System: DrainMaster /loja

## Ajuste de identidade solicitado

Correção do header no scroll: a loja habilita `scrollEffect` no Header compartilhado. Após 50px, aplica a mesma transparência, blur, padding e transição de 400ms da home; ao retornar ao topo recupera o fundo sólido. Quando o footer escuro alcança o header, texto e botão passam ao tratamento claro. O sticky do destaque permanece intacto.

Header e footer comuns solicitados posteriormente: a rota é envolvida por `SiteLayout`; a navegação global substitui a marca e os links no canto do destaque, que conserva o botão do carrinho e filtros móveis. O footer específico foi substituído pelo footer compartilhado após a composição inteira; aviso demonstrativo continua no catálogo. O destaque permanece sticky em top 84px e altura `calc(100dvh - 96px)`, respeitando o header fixo. Testado em 1440px, 900px e 390px sem overflow horizontal; carrinho e menu móvel funcionais.

A loja acompanha a home sem alterar a composição nem o comportamento de rolagem. Tokens de fundo, texto, ciano e pêssego referenciam as variáveis globais de `src/index.css`. Introdução e rodapé agora usam azul escuro; seleção de categoria e contador usam ciano; controles de adicionar usam pêssego. O rodapé tem texto secundário claro e links com hover claro.

Outfit com peso 800 identifica a marca no cabeçalho, como na navegação da home. Playfair Display em peso 700 identifica título, catálogo, detalhes e carrinho. No rodapé, a marca usa Playfair Display em itálico e ciano, como na home. O título inicial tem 30px no desktop; os tamanhos responsivos existentes são preservados. Os parágrafos e controles continuam em Outfit.

Verificação desta alteração: build de produção aprovado; capturas reais em 1440×1000 e 390×844 em `.impeccable/review/loja-desktop.png` e `loja-mobile.png`; sem overflow horizontal; destaque sticky permaneceu na mesma posição após scroll de 850px. Produto, adição ao carrinho, abertura do carrinho, Escape e menu móvel exercitados em Chrome. Detector automático sem achados determinísticos em CSS. Estas regras substituem os pesos, cores de seleção e tratamentos de introdução/rodapé descritos no registro anterior abaixo.

## Overview

Scope: `/loja` only. This records the finished storefront, not a replacement for root `DESIGN.md`, which documents authentication. The selected Hanssen composition is retained while Outfit, Playfair Display and the homepage blue palette carry DrainMaster identity. Its defining features are a large product photograph, rounded panel groups, cut-out labels and a compact catalog.

Implementation sources: `src/pages/Shop.jsx`, `src/pages/shop.css`, `src/lib/shop-catalog.js`. The surface contract is `.impeccable/shop.md`; this record describes implemented behavior. The companion `loja.design.json` holds extension data. No independent creative metaphor is inferred.

## Colors

Primary: ink anchors text, cart/account links and purchase-simulation actions; accent highlights a nonzero cart count. Primary-hover deepens action surfaces. Focus marks keyboard position.

Neutral: page separates modules; panel fills introductions, navigation and catalog controls; muted supports descriptions and demo notices; line outlines options and separates the subtotal. Selected marks active categories and added confirmation. Panel-hover identifies category hover. Peach appears in text selection; the blue scrollbar uses the panel track.

## Typography

Outfit serves the interface. Playfair Display serves the wordmark (16px), intro heading, product detail title and cart/footer branding (26px). Intro copy uses 16px/1.6; product names and catalog headings use 14px; supporting text generally uses 13px and demo notices 11px. At 801–1200px the intro heading is 21px and copy 14px; at 520px and below they become 23px and 16px. Product detail titles become 28px and cart titles 23px at that narrow breakpoint.

## Layout

The page has 12px padding and gaps. Desktop uses two equal flexible columns. The left photograph is sticky at 12px, with height `calc(100dvh - 24px)` and minimum height 540px. The right column stacks modules with 12px gaps. Intro/category columns use 1.3fr/1fr; the intro has 40px padding, minimum height 332px and a 64px internal gap. Five category/cart rows sit beside it. The catalog bar has minimum height 65px and padding 12px 24px; product tiles form two equal columns with 3:4 images. At a 1440px viewport, these rules yield 702px main columns and 345 × 460px product images. Portal links retain two columns; footer links retain three.

At 801–1200px, navigation compresses, intro padding becomes 28px, category padding 16px and footer padding 32px. At 800px and below, the main layout stacks, the photograph loses stickiness and uses 70svh with 408px minimum/700px maximum; desktop navigation becomes an expandable menu and footer padding becomes 40px. At 520px and below, the photograph is exactly 408px high, intro and catalog become single-column, side categories disappear into the menu, intro padding becomes 32px with minimum height 268px/gap 40px, and footer padding becomes 32px 24px. At 360px and below, navigation spacing and wordmark size compress further.

Product dialogs are at most 880px wide with 48px viewport clearance, split equally between image and information; the image has 570px minimum height. At 520px and below, clearance becomes 24px, content stacks, the image is 260px high, and information padding becomes 24px. The cart is a right-aligned panel at most 480px wide, with 12px margins and viewport height minus 24px; its padding changes from 28px to 22px at the narrow breakpoint.

## Elevation & Depth

Panels are flat and separated by page-colored gaps. The mobile menu alone uses a floating shadow (`0 12px 28px #0f1c3426`); slide dots use a small contrast shadow (`0 1px 3px #0f1c3440`). Native modal backdrops use translucent ink (`#0f1c347d`).

## Shapes

Broad panels and image cards use the panel radius; the hero and dialogs use the hero-dialog radius. Category/portal links use the shortcut radius. Product name labels cut into the image with a 20px lower-right corner; hero navigation and highlight labels use opposing 22px cut-out corners. Plus controls and the intro thumbnail are circular. Options and quantity groups use the option radius; search fields and icon controls use 8px.

## Components

- **Navigation and featured photograph:** three manually selected featured products (shirt, bottle, backpack), wrapping arrows and pressed-state dots; no autoplay. Menus expose `aria-expanded`, close on Escape or category selection, and provide account-aware links. The skip link appears on focus. Account links use existing auth state, routing to profile or login/registration.
- **Catalog:** category buttons expose pressed state. Search opens with input autofocus and matches names/categories without case or accent sensitivity. Sorting offers source order, ascending/descending price, and Portuguese name order. Reset controls restore all categories, empty search and source order; empty results offer a clear-filters action. Result counts and add-to-cart messages use status announcements. Category navigation scrolls to the catalog, respecting reduced motion.
- **Product cards:** the entire card opens details; the plus is part of that action. On a fine pointer with hover and no reduced-motion preference, photography scales to 1.055 over 0.8s with `cubic-bezier(.16,1,.3,1)`; the hero uses the same transition to 1.035. Containers clip the zoom; labels and controls remain stationary. Touch and reduced motion keep images at their original scale. Product photography has descriptive alt text; the first two catalog images load eagerly and later ones lazily.
- **Smooth scrolling:** the store uses the existing Lenis dependency with an automatic animation frame loop, 1.1s duration, wheel smoothing and anchors respecting the catalog's 12px CSS scroll margin. Touch remains native. Nested menus/dialogs keep native scrolling, and opening a dialog pauses page scrolling. Reduced-motion changes destroy/recreate Lenis live; unmount destroys it and removes the route-scoped document attribute. Native CSS smooth scrolling is disabled on this route to avoid competing animations and honor reduced motion.
- **Dialogs and focus:** native `dialog.showModal()` supplies modal focus containment. Close buttons receive autofocus; Escape, backdrop clicks and explicit close controls dismiss. Body scrolling is locked while mounted, restored on cleanup, and focus returns to the opening element. Visible focus is a 2px focus-color outline offset by 4px; the search wrapper uses a 2px offset. Reduced-motion preference removes transitions/animations. Feature image entrance lasts 0.45s; panel hover transitions generally last 0.18s.
- **Product configuration:** options use `aria-pressed`; quantities run from 1 to 20 with disabled bounds and live numeric feedback. Add confirmation disables the primary action until option or quantity changes, and offers continuation. Existing product/option lines merge with a cap of 20.
- **Demo cart:** each line supports quantity changes and removal; the cart has empty, editable and review states. Persisted key is `drainmaster-shop-cart-v1`. Loading accepts only an array with known product IDs, valid options, integer quantities 1–20 and unique ID/option pairs; extra fields are stripped and malformed storage falls back to empty. Only ID, option and quantity persist. Storage failure leaves the cart usable in memory. Prices are read from the catalog, stored as integer centavos and formatted as BRL with `pt-BR`.
- **Illustrative assortment:** shirt R$79,90 (P/M/G/GG), bottle R$59,90, backpack R$149,90, mug R$39,90, notebook R$29,90 and cap R$49,90; all except the shirt use `Único`. Categories are Vestuário, Acessórios and Papelaria. Catalog image references are `/shop/camiseta.jpg`, `/shop/garrafa.jpg`, `/shop/bolsa.jpg`, `/shop/caneca.jpg`, `/shop/caderno.jpg`, `/shop/bone.jpg`; the intro thumbnail uses `/hero-bg.jpg`. These three implementation files provide no photographer, licensing or external-origin metadata, so none is asserted here.
- **Simulation:** “Simular compra” switches to a review message without submitting an order or taking payment. Delivery/payment are unavailable. Review can return to editing or close; the cart remains intact. No checkout form, personal-data collection, stock verification, shipping calculation or commerce backend is implemented by this surface.

## Do's and Don'ts

- **Do** preserve this surface's photo-led split layout, responsive stacking, typography and blue palette.
- **Do** retain demo notices in product details, cart and footer, along with modal focus behavior and storage validation.
- **Don't** interpret illustrative products, photography or prices as a real assortment, inventory or sales availability.
- **Don't** apply the `/loja` composition to authentication or overwrite the root design document with this surface record.
