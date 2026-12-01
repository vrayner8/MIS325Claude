# Bill Splitter

A simple bill splitter built with Next.js. It runs locally and needs no login. Nothing is sent anywhere.

## Run it

```
cd bill-splitter
npm install
npm run dev
```

Then open http://localhost:3000.

## Features

- Add, rename and remove people
- **Split evenly**: enter the subtotal and it is divided equally
- **Split by item**: add items and tap who shared each one
- Tax as a percent or a dollar amount; tip presets (15/18/20%) or a custom percent
- Each person pays tax and tip in proportion to what they ordered
- Amounts are worked out in cents, so the shares always add up exactly to the total
