# Ember Goods

A small online store: catalog, cart pricing (regional tax, discount codes, shipping rules) and checkout through a payment gateway. Zero dependencies.

```bash
npm start   # http://localhost:4100
npm test
```

All money is handled as integer cents.

## Deploys

Every merge to `main` is deployed to production. Logs are JSON lines; each line carries the `release` SHA.
