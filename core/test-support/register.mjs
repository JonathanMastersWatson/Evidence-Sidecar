// Test harness only. core/ uses extensionless relative imports (resolved by
// the builder's bundler). Node's own resolver needs the extension, so this
// hook retries a failed relative import with ".ts" appended. It changes no
// behaviour of the code under test.
import { register } from "node:module";

register("./resolve-ts.mjs", import.meta.url);
