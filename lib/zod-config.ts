import { config } from "zod/v4/core";

/**
 * Zod's `allowsEval` feature probe calls `new Function("")` once and
 * catches the throw. Firefox still reports the caught call as a CSP
 * violation, which fills the console on every route. JIT-less mode
 * skips the probe entirely; the trade-off is negligible for the one
 * small schema this app validates.
 *
 * Imported for its side effect from client modules that load on every
 * route (the site header and the `comparePages` tool), so the flag is
 * set before any schema is created.
 */
config({ jitless: true });
