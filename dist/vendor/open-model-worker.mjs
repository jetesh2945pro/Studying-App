import { WebWorkerMLCEngineHandler } from './webllm-0.2.89.mjs';
const handler = new WebWorkerMLCEngineHandler();
self.addEventListener('message', event => handler.onmessage(event));
