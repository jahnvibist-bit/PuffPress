import { useEffect, useId, useRef, useState } from "react";
import "./DeviceConnection.css";
import "./DeviceConnectionGuide.css";

export default function DeviceConnection({device, onPair, pairingLoading}) {
  const frame = useRef(null);
  const [activeId, setActiveId] = useState(() => sessionStorage.getItem("puffpress-sharing-device"));
  const [status, setStatus] = useState("");
  const paired = Boolean(device && localStorage.getItem("puffpress-device-token"));
  const running = paired && activeId === device.id;
  const elsewhere = running && status === "Another tab is sharing";
  const connected = elsewhere || (running && status.startsWith("Connected!"));
  const connecting = running && status === "Connecting…";
  const hint = !paired ? "Pair this device" : elsewhere ? "Connected in another tab. Disconnect there." :
    running ? (status + " · Click to disconnect") : "Connect this device";

  const helpId = useId();
  const guideKey = paired ? "puffpress-connect-guide:" + device.id : null;
  const [dismissedHere, setDismissedHere] = useState(null);
  const [, refreshGuide] = useState(0);
  useEffect(() => {
    function syncGuide(event) {
      if (event.key === guideKey || event.key === null) refreshGuide(value => value + 1);
    }
    window.addEventListener("storage", syncGuide);
    return () => window.removeEventListener("storage", syncGuide);
  }, [guideKey]);

  const showGuide = guideKey && !elsewhere && dismissedHere !== guideKey &&
    localStorage.getItem(guideKey) !== "seen";
  function dismissGuide() {
    setDismissedHere(guideKey);
    try {
      localStorage.setItem(guideKey, "seen");
    } catch {
      // The current visit still remembers dismissal if storage is full.
    }
    switchRef.current?.focus();
  }
  const switchRef = useRef(null);
  const canReconnect = paired && !running && !elsewhere && !showGuide;
  const [popupDevice, setPopupDevice] = useState(null);

  useEffect(() => {
    if (!canReconnect) {
      setPopupDevice(null);
      return;
    }

    setPopupDevice(guideKey);
    }, [canReconnect, guideKey]);

  let reminder = "";
  if (elsewhere) {
    reminder = "Connected in another tab.";
  } else if (canReconnect && popupDevice === guideKey) {
    reminder = "Tap to reconnect.";
  }
  useEffect(() => {
    function receive(event) {
      if (frame.current && event.origin === location.origin &&
          event.source === frame.current.contentWindow && event.data?.type === "puffpress-device-status") {
        setStatus(event.data.message === "Connecting..." ? "Connecting…" : event.data.message);
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);

  function toggle() {
    if (!paired) return onPair();
    setStatus("Connecting…");
    if (running) sessionStorage.removeItem("puffpress-sharing-device");
    else sessionStorage.setItem("puffpress-sharing-device", device.id);
    setActiveId(running ? null : device.id);
  }
  return <div className="pp-switch-guide-wrap">
    <button ref={switchRef} aria-describedby={showGuide || reminder ? helpId : undefined}
      type="button" className="pp-mini-switch" role="switch"
      aria-label={"This device connection. " + hint} title={hint} aria-checked={connected}
      disabled={pairingLoading} onClick={toggle}>
      <span className="pp-mini-dot" aria-hidden="true" />
      {connected ? "Connected" : running && status === "Reconnecting…" ? status : connecting ? "Connecting…" : "Disconnected"}
    </button>
    {showGuide && <div className="pp-switch-guide">
      <p id={helpId}>Connect your device here. Turn this switch on to share storage, or off to disconnect.</p>
      <button type="button" onClick={dismissGuide}>Got it</button>
    </div>}
    {reminder && (
  <div className="pp-switch-guide">
    <p role="status" id={helpId}>{reminder}</p>

    {canReconnect && (
      <button
        type="button"
        onClick={() => {
          setPopupDevice(null);
          switchRef.current?.focus();
        }}
      >
        Dismiss
      </button>
    )}
  </div>
)}
    {running && <iframe hidden ref={frame} src="/device.html" title="Device connection" />}
  </div>;
}
