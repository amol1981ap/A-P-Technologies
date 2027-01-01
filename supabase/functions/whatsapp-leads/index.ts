// WhatsApp Business messages into the lead inbox. See handler.ts for what it does and the secrets it needs.
import { handleRequest } from './handler.ts';

Deno.serve((req) => handleRequest(req));
