# D'Hondt Chile

Plataforma web interactiva para aprender, simular y analizar la asignación de escaños mediante el método D'Hondt en el sistema electoral chileno (Ley N° 18.700, artículo 121).

Todo el cálculo ocurre en el navegador: no hay backend, no se envían datos y los escenarios se guardan en `localStorage`.

## Módulos

- **Aprende** · visualizador paso a paso del algoritmo, matriz didáctica, procedimiento jerárquico de 3 niveles, exclusión de nulos/blancos y glosario.
- **Simulador** · editor de pactos, partidos y candidaturas; magnitud M de 2 a 10; matriz de cocientes; Cifra Repartidora; desglose por pacto, partido y voto preferencial; umbral electoral y corrección de paridad; carga masiva CSV/JSON; carga de resultados oficiales y proyección con la magnitud 2029.
- **Cobertura territorial** · los 28 distritos de diputados (155 escaños) y las 16 circunscripciones senatoriales (50 escaños). El selector de territorio ajusta el nombre y la magnitud M del escenario.
- **Estrategia** · demostrador de unidad de listas, efecto arrastre, umbral efectivo de Lijphart y análisis marginal conectado al simulador.
- **Recursos** · acta de escrutinio, exportación/importación JSON y CSV, reporte PNG y reporte PDF vía impresión del navegador.
- **Metodología** · descripción de la app, marco legal, pasos de cálculo, fuentes de datos, cómo usarla y limitaciones.

## Stack

- React 18 + TypeScript
- Vite
- Tailwind CSS
- Lucide React
- Vitest
- `xlsx` (solo para el script de extracción de datos oficiales)

## Uso

```bash
npm install
npm run dev      # servidor de desarrollo
npm test         # pruebas del motor, datos oficiales y parser CSV
npm run build    # verificación de tipos + bundle de producción
npm run preview  # sirve el build
npm run data:build  # regenera el dataset desde las planillas del TRICEL
```

El build queda en `dist/` y puede desplegarse en cualquier hosting estático.

## Despliegue

- **Repositorio:** https://github.com/juancarlosorosticalopez2-rgb/dhondt-chile
- **Producción:** https://dhondt-chile.pages.dev (Cloudflare Pages)

Para publicar una nueva versión:

```bash
npm run build
npx wrangler pages deploy dist --project-name dhondt-chile --branch main
```

Wrangler requiere autenticación previa con `npx wrangler login` (OAuth) o una variable `CLOUDFLARE_API_TOKEN`.

## Estructura

```
src/
  App.tsx                     navegación por pestañas y estado compartido
  types.ts                    tipos del escenario y de los resultados
  data/
    presets.ts                escenarios de ejemplo y utilidades de edición
    territories.ts            catálogo de 28 distritos y 16 circunscripciones
    real-results.json         resultados oficiales agregados (TRICEL)
    realResults.ts            tipos y conversión de resultados oficiales a escenario
  lib/
    dhondt.ts                 motor D'Hondt, 3 niveles, umbral, paridad y marginal
    dhondt.test.ts            pruebas del motor y del parser CSV
    csv.ts                    parser/generador CSV
    scenario.ts               normalización, JSON, persistencia y descargas
    report.ts                 acta PNG (canvas) y acta PDF (impresión)
    format.ts                 formato numérico es-CL
  components/
    ui.tsx                    primitivas de interfaz
    learn/                    módulo educativo
    simulator/                editor, matriz, datos oficiales y resultados
    strategy/                 los cuatro pilares estratégicos
    resources/                exportación e importación
    methodology/              descripción, marco legal y fuentes
scripts/
  build-real-results.mjs      descarga y agrega las planillas oficiales del TRICEL
```

## Motor de cálculo

1. **Nivel 1 · Pactos.** Se suman los votos válidos de cada pacto y se dividen por `1, 2, 3… M`. Los `M` cocientes mayores asignan los escaños de cada lista. El `M`-ésimo cociente es la **Cifra Repartidora**.
2. **Nivel 2 · Partidos.** Los escaños de cada pacto se reparten entre sus partidos aplicando nuevamente D'Hondt sobre los votos de cada partido. Si un partido recibe más escaños que candidaturas tiene, el excedente pasa al siguiente cociente del pacto.
3. **Nivel 3 · Candidaturas.** Dentro de cada partido con escaños, resultan electas las candidaturas con mayor voto preferencial individual.

Los empates se resuelven de forma determinista por el orden de la lista.

### Umbral electoral

Es una simulación didáctica del umbral del artículo 121:

- `5%` de los votos válidos del distrito.
- `5% o bancada`: exime del umbral a un pacto que, sin umbral, obtenga al menos 8 escaños.

En la ley chilena el 5% se mide a nivel nacional y la cláusula de bancada exige 8 parlamentarios; aquí se adapta al distrito simulado y se rotula como simulación.

### Paridad

Corrección posterior a la asignación: si la nómina electa de un pacto queda desequilibrada en más de un escaño entre mujeres y hombres, se reemplaza la candidatura electa de menor votación del género sobrerrepresentado por la candidatura no electa de mayor votación del género subrepresentado **dentro del mismo pacto**. Es una aproximación didáctica y no replica el mecanismo legal completo de paridad de listas.

### Análisis marginal

Para cada pacto se busca, por búsqueda binaria sobre el propio motor, el mínimo de votos adicionales que cambia la repartición a su favor. Luego se compara la asignación resultante con la línea base para identificar al pacto que perdería el escaño.

### Magnitudes territoriales

- **Diputados:** 28 distritos y 155 escaños según la Resolución O-129/2026 del SERVEL (Diario Oficial, abril 2026), que actualiza la asignación con el Censo 2024 y aplica desde las elecciones de 2029. La app conserva además la magnitud anterior de cada distrito modificado.
- **Senadores:** 16 circunscripciones, una por región, con 50 escaños en total (Ley 18.700, art. 190). Ñuble es la circunscripción 16.

El selector de territorio del simulador usa la nueva asignación de diputados; M sigue siendo editable para simular distribuciones anteriores o escenarios hipotéticos.

### Datos oficiales y proyecciones

- **Resultados oficiales del TRICEL:** elección de diputados 2025 en los 28 distritos; senadores 2025 en las circunscripciones 1, 2, 4, 6, 9, 11 y 14; senadores 2021 en las circunscripciones 3, 5, 7, 8, 10, 12, 13, 15 y 16. Son 44 territorios con resultados a nivel de candidatura, pacto y partido, más votos nulos, blancos, válidos e inscritos.
- El dataset se genera con `npm run data:build` desde las planillas oficiales publicadas en <https://tribunalcalificador.cl/resultados_de_elecciones/> y se guarda agregado en `src/data/real-results.json`. Las descargas originales quedan en `.cache/tricel/` (fuera de Git).
- En el simulador, al elegir un territorio se puede cargar el resultado oficial. El motor reproduce la nómina oficial de electos en los 44 territorios; esto se verifica en `src/data/realResults.test.ts`.
- **Proyección:** “Proyectar 2029” carga los mismos votos con la nueva magnitud de distrito, y en el Senado prepara la base para la próxima renovación. Después se pueden editar votos, pactos y candidaturas para construir escenarios.
- Las planillas oficiales no informan género de las candidaturas, por lo que la corrección de paridad no se aplica automáticamente a los datos reales.

## Formatos de datos

### CSV

```csv
pacto,partido,candidato,genero,votos,color
Pacto Ejemplo,Partido A,Ana Pérez,F,42000,#2563EB
Pacto Ejemplo,Partido A,Luis Soto,M,31000,#2563EB
```

- Acepta coma o punto y coma.
- `genero`: `F`, `M`, `X` (o femenino/masculino).
- `color` es opcional.
- La primera fila puede ser encabezado.

### JSON

El formato exportado por la app:

```json
{
  "format": "dhondt-chile",
  "version": 1,
  "exportedAt": "2026-01-01T00:00:00.000Z",
  "scenario": {
    "name": "Mi escenario",
    "M": 5,
    "nullVotes": 1200,
    "blankVotes": 300,
    "territoryId": "dip-10",
    "sourceLabel": "TRICEL · Resultados oficiales Diputados 2025 · M=8",
    "pacts": [
      {
        "id": "p1",
        "name": "Pacto A",
        "color": "#2563EB",
        "parties": [
          {
            "id": "pt1",
            "name": "Partido A",
            "candidates": [
              { "id": "c1", "name": "Ana Pérez", "gender": "F", "votes": 42000 }
            ]
          }
        ]
      }
    ]
  },
  "options": {
    "thresholdMode": "none",
    "thresholdPct": 5,
    "parity": false,
    "benchSeats": 8
  }
}
```

También acepta un JSON que contenga directamente el objeto `scenario` (sin el envoltorio). Al importar se regeneran los identificadores internos.

## Reportes

- **PNG**: se dibuja un acta en canvas 2× con cabecera, KPIs, matriz de cocientes completa y nómina electa.
- **PDF**: se abre una ventana de impresión con el acta. En el diálogo del navegador se elige “Guardar como PDF”. Requiere permitir ventanas emergentes.

## Notas

Herramienta educativa independiente. No constituye una proyección oficial ni un documento del Servicio Electoral de Chile. Los escenarios de ejemplo son ficticios; los datos oficiales incorporados provienen de las publicaciones del TRICEL y las magnitudes de la Resolución O-129/2026 del SERVEL.

Diseño basado en el sistema visual “Sistema D'Hondt Chile” adjunto al proyecto.
