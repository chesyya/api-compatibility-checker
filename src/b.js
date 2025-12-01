"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const baosky = require("@baosky/plugin");
function Test() {
    baosky.system.onEvent(baosky.system.eventId.Browser.Disconnect, () => { });
}
//# sourceMappingURL=b.js.map