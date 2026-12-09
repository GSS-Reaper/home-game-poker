// Runs the on-device AI model off the main thread, so the table stays smooth while the coach writes.
import { WebWorkerMLCEngineHandler } from '../vendor/web-llm-0.2.89.js';
const handler = new WebWorkerMLCEngineHandler();
self.onmessage = msg => handler.onmessage(msg);
