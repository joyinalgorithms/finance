# Bank Card and Logo Images

Each bank or wallet uses a matching pair of files in `/public/cards/`: `<bank>.png` for the fund-source card background and `<bank>logo.png` for its logo. The app matches these assets by account ID or normalized bank name. Logos appear in both the onboarding picker and the fund-source cards.

Available filename pairs:

`bdo`, `bpi`, `chinabank`, `eastwest`, `gcash`, `gotyme`, `landbank`, `maribank`, `maya`, `metrobank`, `paypal`, `pnb`, `rcbc`, `securitybank`, and `unionbank`.

For example, `/cards/bdo.png` is the BDO card background and `/cards/bdologo.png` is its logo. Files in `public` are served by Vite as static assets. Cash and custom institutions without a matching pair keep the existing gradient and generated icon fallbacks.
