/* Runs the checks in test-body.js against the real quest.js source.
   const/let inside eval stay scoped to the eval, so both files are
   concatenated and evaluated together. */
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const fs = require("fs");
const engine = fs.readFileSync("quest.js", "utf8").replace(/^"use strict";/, "");
const body = fs.readFileSync("test-body.js", "utf8");
eval(engine + "\n" + body);
