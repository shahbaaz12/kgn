'use strict';

// The homepage checklist opens in Studio with this layout and stylesheet.
const trailPack = Object.freeze({
  html: `<native-window title="Trail pack">
  <label id="heading">Day hike</label>
  <native-checkbox id="map" checked>Trail map</native-checkbox>
  <native-checkbox id="water" checked>Water bottle</native-checkbox>
  <native-checkbox id="aid">First aid kit</native-checkbox>
  <progress id="packed" max="3" value="2"></progress>
  <label id="total">2 of 3 packed</label>
  <button id="reset">Reset</button>
</native-window>`,
  css: `native-window {
  width: 340px;
  height: 292px;
  padding: 20px;
  gap: 8px;
}
#heading { height: 32px; font-size: 20px; font-weight: bold; }
native-checkbox { height: 26px; }
progress { height: 12px; }
#total { height: 24px; }
button { width: 96px; height: 32px; }`
});
