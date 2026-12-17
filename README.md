# Fieldnote

A browser-first study diary with a Next Up board, interactive study desk, local widgets, source search, notes, practice, focus sessions, and recall reviews.

## Run it

No dependency installation or API key is needed for the base site. From the project root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8000. Notes, timers, and study progress belong to the browser and exact site address; running a local copy does not copy them from the live site.

## Edit and verify

- `dist/index.html` is the homepage.
- `student/` contains the Study Hub source templates and shared chat markup. For changes to the shared chat, update its copy in `dist/index.html` and the fragment in `student/doc-coach.html`.
- `styles/` contains the styles. Hashed CSS and `dist/study.html` are generated.
- `dist/` contains the browser JavaScript and the published static assets.
- Run `bash scripts/check-student.sh` with Node.js and Python 3 installed to regenerate the site and run the tests.

Publish the contents of `dist/` to a static host. The optional browser model needs a compatible desktop browser and an explicit model download. Research uses public source indexes. Included Check downloads are binaries; this repository contains Fieldnote web source, not the source of the native Check apps.

The source export does not include saved browser data, credentials, or the original hosting account configuration.

To enable PDF import, the optional browser AI, and native Check downloads in a clone, run `python3 scripts/fetch-assets.py` once first. It fetches the release's prebuilt assets from Fieldnote's public site and verifies their hashes. The GitHub repository contains the full Fieldnote web source; bulky third-party assets and native app binaries are fetched separately. The unmodified complete runnable ZIP is also available in the owner's chat.
