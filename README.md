<p align="center"><img src="docs/assets/readme/acrox-banner.svg" alt="Acrox TV: productora audiovisual, contenido y proyectos" width="100%"></p>

# Acrox TV

Sitio de una productora audiovisual regional: reúne presentación comercial, servicios, proyectos y contenido de streaming para que clientes y audiencia encuentren el trabajo y el contacto en un mismo lugar.

<p>
  <a href="https://acrox-tv.vercel.app">Ver sitio</a> ·
  <a href="https://github.com/MaxiPerlo15/acrox-tv/wiki">Wiki del proyecto</a> ·
  <a href="#guia-tecnica">Guía técnica</a>
</p>

<p>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-111111?logo=nextdotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white">
</p>

<a id="recorrido"></a>
## Recorrido

- [Qué resuelve](#que-resuelve)
- [El sitio en escritorio y móvil](#experiencia-en-produccion)
- [Capacidades](#capacidades)
- [Stack y decisiones](#stack-y-decisiones)
- [Documentación](#documentacion)
- [Guía técnica](#guia-tecnica)

<a id="que-resuelve"></a>
## Qué resuelve

Una puerta de entrada para potenciales clientes y un espacio propio para descubrir el contenido de la productora. La experiencia combina identidad, trabajos, servicios y streaming; el contacto por WhatsApp permite iniciar una consulta con un mensaje prearmado.

<a id="experiencia-en-produccion"></a>
## El sitio en escritorio y móvil

| Escritorio · 1440 px | Móvil · 390 px |
| --- | --- |
| ![Portada de Acrox TV, vista escritorio](docs/assets/readme/acrox-desktop.png) | ![Portada de Acrox TV, vista móvil](docs/assets/readme/acrox-mobile.png) |

<a id="capacidades"></a>
## Capacidades

- **Presentación y servicios:** identidad de la productora, propuesta audiovisual y vías de contacto.
- **Proyectos:** catálogo con filtros por categoría, selección móvil y carruseles para recorrer trabajos.
- **Streaming y redes:** sección de ALTA DATA ¡TE TIRE!, con una integración general de YouTube e Instagram para mostrar vivos, episodios y publicaciones.
- **Contacto:** formulario con validación, mensaje prearmado para WhatsApp, correo y perfiles sociales.

**ALTA DATA:** una de las propuestas de streaming de Acrox TV.

![Sección del programa ALTA DATA en el sitio de Acrox TV](docs/assets/readme/acrox-program-production.png)

![Diagrama del recorrido: conocer la productora, explorar su contenido e iniciar una consulta](docs/assets/readme/acrox-program-flow.svg)

### Caso de estudio

**Contexto:** una productora necesita presentar su trabajo a clientes y acercar su contenido a la audiencia. **Decisión:** combinar la presentación comercial, el catálogo de proyectos y las integraciones de medios dentro de un mismo sitio. **Alcance resultante:** una experiencia que permite conocer la propuesta, recorrer trabajos, descubrir contenido audiovisual e iniciar una consulta.

<a id="stack-y-decisiones"></a>
## Stack y decisiones

Next.js 16 · React 19 · TypeScript. La aplicación separa presentación, casos de uso, dominio e infraestructura. Las credenciales y consultas a proveedores se resuelven en el servidor; una caché en memoria permite reutilizar contenido cuando una fuente se demora o falla.

<a id="documentacion"></a>
## Documentación

- [Wiki del proyecto](https://github.com/MaxiPerlo15/acrox-tv/wiki): contexto y documentación ampliada.
- [Arquitectura](docs/ARCHITECTURE.md) · [auditoría de rendimiento](docs/performance-audit.md) · [deuda técnica](docs/tech-debt.md).

<a id="guia-tecnica"></a>
<details>
<summary>Guía técnica, desarrollo local e integraciones</summary>

## Objetivos y alcance

El sitio busca que un potencial cliente entienda los servicios, conozca trabajos y encuentre una vía directa de contacto, mientras la audiencia puede acceder al contenido audiovisual desde una web propia.

| Área | Implementación |
| --- | --- |
| Home | Presentación, streaming, proyectos destacados, servicios y contacto. |
| Portfolio | Ruta `/proyectos`, filtros por categoría y carruseles. |
| Medios | Feed general de YouTube e Instagram en la sección de streaming. |
| Contacto | Validación en el navegador y apertura de WhatsApp con un mensaje contextual. |
| Información del sitio | Páginas `/privacy` y `/terms`, con preferencias de analítica en privacidad. |

La integración de medios utiliza un canal y una playlist de YouTube, y una cuenta de Instagram configurados en el servidor. La disponibilidad del contenido depende de estas fuentes y de sus credenciales.

El contacto abre WhatsApp; el sitio no implementa un backend de entrega de mensajes o correos. La edición de contenido mediante CMS queda fuera del alcance actual.

## Cómo se trabajó

- **Secciones enfocadas:** la home compone componentes para presentación, streaming, servicios, proyectos y contacto.
- **Contenido local:** el catálogo de proyectos se mantiene separado de la interfaz y puede recorrerse por categorías.
- **Integraciones encapsuladas:** los clientes de YouTube e Instagram viven en infraestructura, sin trasladar credenciales al navegador.
- **Continuidad ante fallos:** la interfaz contempla carga, estados vacíos, errores y enlaces externos; el servidor puede reutilizar snapshots de contenido.
- **Documentación de decisiones:** arquitectura, auditorías y deuda técnica acompañan la evolución del sitio.

## Organización

```text
src/
├── app/              # Páginas, metadata y endpoints HTTP
├── components/       # Secciones, catálogo, carruseles y formulario
├── application/      # Casos de uso de medios y contacto
├── domain/           # Contenido, modelos y validaciones
├── infrastructure/   # Clientes de proveedores y caché
└── lib/              # Configuración y utilidades compartidas
```

## Desarrollo local

**Requisito:** Node.js 20.9 o posterior y npm.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Abrir [localhost:3000](http://localhost:3000). Next.js carga `.env.local` en desarrollo; `.env.example` sirve como plantilla.

Los datos públicos de contacto y redes deben configurarse antes de compilar para producción. Las credenciales de YouTube e Instagram pertenecen al servidor: no publicarlas ni exponerlas con el prefijo `NEXT_PUBLIC_`.

## Verificación

```bash
npm run test:contracts
npm run lint
npm run build
npx playwright install
npm run test:e2e
```

| Comando | Uso |
| --- | --- |
| `npm run dev` | Desarrollo local. |
| `npm run build` / `npm run start` | Compilar y servir la versión de producción local. |
| `npm run test:contracts` | Contratos y pruebas del adaptador de medios. |
| `npm run test:e2e` | Pruebas de navegador con Playwright. |
| `npm run perf:audit:local` | Auditoría local de rendimiento. |

Complementar las pruebas con una comprobación de las integraciones configuradas.

## Feed e integración de medios

`GET /api/acroxtv-feed` reúne el contenido del sitio en un único payload: `liveItem`, `latestEpisode`, `topEpisode`, `episodes`, `instagram`, `youtubeError` e `instagramError`. La respuesta usa `Cache-Control: private, no-store, max-age=0`.

La interfaz prioriza un vivo disponible, luego el último episodio y, si no hay contenido, un enlace al canal. Los carruseles permiten recorrer episodios y publicaciones; los estados vacíos y de error ofrecen salidas hacia las plataformas externas.

Las consultas se deduplican y la caché del servidor conserva contenido en memoria del proceso. No es almacenamiento compartido ni persistencia entre reinicios.

Para profundizar, consultar `src/app/api/acroxtv-feed/route.ts`, los clientes de `src/infrastructure/` y [la documentación de arquitectura](docs/ARCHITECTURE.md).

## Contrato del registro de programas

`src/domain/programs.ts` exporta `PROGRAMS` como la fuente pública de programas canónicos, `ProgramSlug` como su unión de slugs y `programPath` para generar rutas directas. Los consumidores deben derivar rutas desde estos exports, sin aceptar IDs de proveedores desde el navegador.

```ts
import { PROGRAMS, programPath, type ProgramSlug } from "@/domain/programs";

const slug: ProgramSlug = PROGRAMS[0].slug;
const href = programPath(slug); // "/alta-data-te-tire"
```

`assertProgramRegistry` recibe `programs`, `staticRouteSegments` y `publicRootPaths`; valida que cada slug use kebab-case, sea único y no colisione con reserved segments, static route segments o public-root paths. Los dos últimos inputs deben obtenerse de los directorios inmediatos de `src/app` y de las rutas raíz de `public`, respectivamente, para que una ruta o asset nuevo no vuelva inaccesible un programa.

## Contrato de fuentes de medios por programa

`src/infrastructure/program-media-sources.ts` es un módulo server-only que exporta `PROGRAM_MEDIA_SOURCES`. Su registro exhaustivo asigna a cada `ProgramSlug` únicamente su fuente de YouTube autorizada; los identificadores de playlist no deben llegar desde el navegador ni provenir de parámetros públicos.

`fetchProgramYouTubeFeed` recibe una fuente `ProgramYouTubeSource` del registro y devuelve solamente los episodios normalizados de su playlist. Los consumidores deben resolver la fuente en el servidor y propagar errores del proveedor sin sustituir contenido de otro programa. La protección por cuota de una fuente programática está aislada de la alimentación legacy de Acrox TV.

## API pública de medios por programa

`GET /api/acroxtv-feed/[slug]` solo acepta slugs registrados; un slug desconocido devuelve `404` sin cuerpo. Todas las respuestas usan `Cache-Control: private, no-store, max-age=0`. La respuesta `200` contiene `programSlug`, `episodes`, `instagram` y `live`. Cada fuente puede estar `available` o `stale` con `items` y `asOf` derivado de la caché, `error` sin contenido sustituto, o `unavailable` (como ocurre con `instagram` y `live` en el feed por programa).

</details>
