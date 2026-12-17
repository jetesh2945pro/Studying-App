# Fieldnote Motion Studio
The main Fieldnote pages remain static HTML and do not load the React bundle. Open `/motion-studio.html` for the isolated React, TypeScript, Tailwind CSS 4, and Motion experience.

Rebuild the checked-in assets with Node.js from the repository root:
```sh
npm --prefix aceternity ci --ignore-scripts
node aceternity/build.mjs
bash scripts/check-student.sh
```

The original components come from the [Aceternity UI registry](https://ui.aceternity.com/) and are credited in their source. The application retains their interactions but uses Fieldnote content, its own locally served artwork, and browser-only file previews. The access-restricted animated grid is not included. This is an application integration, not an Aceternity component distribution.
