# Event image assets

`client/public/images/events/` contains **100 locally hosted original SVG covers**, one for each managed demonstration event. They are vector illustrations, not photographs. The artwork uses hand-authored SVG geometry, gradients, and category labels; no third-party image, font, or remote image service is embedded. There is no external license to claim. Production organizers should upload or link assets they are authorized to use.

The files average about 1.8 KB (179,331 bytes total in the Stage 3 set). Run `node server/generateEventArt.js` to regenerate them. Event records use root-relative paths such as `/images/events/eventora-demo-01-01.svg`, which work in Vite and are served from `client/dist` by Express.

The previous card error handler silently hid failed images. The current records all use local paths; HTTP checks returned `200 image/svg+xml` for all 100, and headless Chrome decoded all 100. The actual old failure could not be reproduced from the current persisted records. The silent handler was the reason the browser gave no visible diagnostic. Event cards now keep a designed fallback, and production Express serves the built static assets. Covers omit event titles in the artwork so the UI heading stays readable without duplicate lettering.
