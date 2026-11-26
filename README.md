# Mechanism Lens

Point your phone at an everyday object and receive field notes that separate visible observations from uncertain explanations. Connect with Pollinations Pay so each user pays from their own authorized balance. Includes a clearly labelled free, hand-written offline example.

## Run

Serve this folder on HTTPS (or localhost), for example `python3 -m http.server`. Open the page, choose a photo with the camera or file picker, connect with Pollinations, and press Explain. The browser downsizes and re-encodes the image locally before sending it to Pollinations. The selected photo is sent only on the explicit analysis request. The app does not save photos or results. API keys are managed by the official Pollinations Connect component, not manually entered into the app.

The example is hand-written and does not use AI. Generated results can be inaccurate; they should not be used as diagnosis or repair instructions. One request is made per click and charges can occur even if cancelled. To test without spending: `node --test test.mjs`.

The official Connect script is delivered from jsDelivr. Image and text requests go to Pollinations; consult their privacy policy before submitting personal or sensitive images. Live OAuth and vision availability depend on external services.

[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)
