# Club Glam (Casa Glam)
Sistema digital de lealtad. Va aparte de la agenda y no toca su base de datos.
- `/` y `/c/...`: tarjeta de la clienta. `/caja`: caja de Pamela (con PIN).
- Datos: Durable Object con SQLite; se crea solo al publicar.

## Publicar
1. `npm install`
2. `npx wrangler login`
3. `npx wrangler deploy`
4. `npx wrangler secret put ADMIN_PIN` (PIN de la caja; usa 6 números o más)

Probar en la PC: crea `.dev.vars` con `ADMIN_PIN=1234` y ejecuta `npm run dev`. Pruebas: `node test.mjs`. Demostración: `node demo.mjs`.

En línea: https://casa-glam-club.novamarketingstudiocr.workers.dev. Cada cambio en la rama `club-glam` se publica solo.
