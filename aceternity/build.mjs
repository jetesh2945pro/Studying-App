import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const here=fileURLToPath(new URL('.',import.meta.url)), out=path.resolve(here,'../dist/fieldnote-motion');
await build({absWorkingDir:here,entryPoints:['src/main.tsx'],outdir:out,bundle:true,format:'esm',jsx:'automatic',minify:true,legalComments:'eof',target:['es2022'],alias:{'@/lib/utils':path.join(here,'src/lib/utils.ts')},define:{'process.env.NODE_ENV':'"production"'}});
const r=spawnSync(process.execPath,[path.join(here,'node_modules/@tailwindcss/cli/dist/index.mjs'),'-i','src/motion.css','-o',path.join(out,'main.css'),'--minify'],{cwd:here,stdio:'inherit'});
if(r.status!==0)process.exit(r.status||1);
