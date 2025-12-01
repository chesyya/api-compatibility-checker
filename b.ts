import * as baosky from '@baosky/plugin'
function Test() {
    baosky.system.onEvent(baosky.system.eventId.Browser.Disconnect, () => {})
}
