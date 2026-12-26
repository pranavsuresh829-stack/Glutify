# Glutify

Glutify screens available ingredient text for potential gluten sources. It is an informational tool, not a food safety certification or a substitute for checking the actual package.

## Development

- Install dependencies: `npm ci`
- Start development server: `npm run dev`
- Run regression tests: `npm test`
- Check types: `npx tsc --noEmit`
- Lint and build: `npm run lint && npm run build`

## Data and scope

The barcode lookup uses [Open Food Facts](https://world.openfoodfacts.org/), a community-maintained database. Records may be incomplete or out of date. Ingredient text is screened in English and French. The app does not verify the absence of cross-contact or the accuracy of the database, and never certifies a food as gluten-free. The record update date is not a package-label verification date.

Ingredient matching and precautionary-statement handling are informed by [Celiac Canada](https://celiac.ca/resources/food-labelling/) and [CFIA's French-language labelling guidance](https://inspection.canada.ca/fr/etiquetage-aliment/etiquetage/consommateurs/allergenes). The rules are not exhaustive and should be reviewed by a qualified expert.

The optional secondary lookup uses [USDA FoodData Central](https://fdc.nal.usda.gov/api-guide/) (public-domain CC0 data). Set `USDA_FDC_API_KEY` server-side only. Preview uses a bounded process-local safeguard by default; production requires `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for atomic shared quota reservation. See [quota setup and mobile release notes](docs/v1.4-preview.md). Exact validated GTIN matches only; Canadian market records preferred. USDA no-match ingredient assessments remain unknown. Without a key, the primary Open Food Facts flow still functions.

Canadian recalls are fetched from the [official gluten and wheat RSS feeds](https://recalls-rappels.canada.ca/en/rss-feeds), attributed and linked to the official notices. The app also links to [Celiac Canada's product finder](https://celiac.ca/gluten-free-product-finder/); obtain permission before automating reuse.

See [V1.3 data and competitor notes](docs/v1.3-data-and-competition.md).

## Before wider release

Run the tests, test physical iOS and Android camera and label flows, validate against real bilingual Canadian packaging, and obtain expert review of the screening approach. See [release QA notes](docs/release-qa.md) and the tracked [device/OCR release gate](https://github.com/pranavsuresh829-stack/Glutify/issues/4).
