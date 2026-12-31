import { ocean } from "./Ocean.js";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  getDevices,
  getFiles,
  getstorage,
  deleteFile,
  restoreFile,
  purgeFile,
  uploadFile,
  loginOwner,
  createPairing,
  removeDevice,
  downloadFile,
  setDevicePriority,
  updateDeviceDetails,
} from "./api.js";
import { signUpUser, signOutUser, supabase } from "./supabase.js";
import DeviceConnection from "./components/DeviceConnection.jsx";
import FileList from "./components/FileList.jsx";
import HelpBot from "./components/HelpBot.jsx";
import PairCode from "./components/PairCode.jsx";
import "./PopupLayout.css";
import "./App.css";
import "./components/PairingLayout.css";
import "./FormControls.css";

const PAGES = [
  ["home", "⌂", "Home"],
  ["files", "▤", "My Files"],
  ["devices", "⌁", "Devices"],
  ["help", "♡", "Help"],
];

const GUIDE_STEPS = [
  {
    title: "Set up a device",
    text: "On Home, choose Add Device. Scan the code on the device sharing storage, give it a name, choose a storage limit, and connect it from its dashboard.",
    clip: import.meta.env.VITE_DEMO_SETUP_URL || "/demos/01-device-setup.mp4",
  },
  {
    title: "Upload and find a file",
    text: "Choose Upload on Home. In My Files, open “Where is this file stored?” to see which devices hold your file.",
    clip: import.meta.env.VITE_DEMO_UPLOAD_URL || "/demos/02-upload-and-find.mp4",
  },
  {
    title: "Reconnect and download",
    text: "If a device holding the parts you need is offline, open its dashboard and use the switch beside your name. Then return to My Files and choose Download.",
    clip: import.meta.env.VITE_DEMO_RECONNECT_URL || "/demos/03-reconnect-and-download.mp4",
  },
  {
    title: "Edit priority and shared space",
    text: "In Devices, choose priority 1 to use a device first for new uploads. Select the pencil, enter the shared storage limit in MB, and save.",
    clip: "/demos/04-priority-and-space.mp4",
  },
];

const FOURTEEN_DAYS = 14 * 24 * 60 * 60 * 1000;

function formatStorage(gb) {
  const value = Number(gb) || 0;

  if (value <= 0) return "0 MB";

  if (value < 1) {
    return `${Number((value * 1024).toFixed(2))} MB`;
  }

  return `${value.toFixed(2)} GB`;
}

function formatFileSize(bytes) {
  const value = Number(bytes) || 0;
  if (value >= 1024 ** 3) return `${(value / 1024 ** 3).toFixed(2)} GB`;
  if (value >= 1024 ** 2) return `${(value / 1024 ** 2).toFixed(2)} MB`;
  if (value >= 1024) return `${(value / 1024).toFixed(2)} KB`;
  return `${value} B`;
}

function OceanView({ mode, done }) {
  const root = useRef(null);
  useEffect(() => ocean(root.current, mode, done), [mode, done]);
  return <div ref={root} />;
}

function App() {
  const [screen, setScreen] = useState("intro");
  const done = useCallback(() => setScreen(""), []);
  const [activePage, setActivePage] = useState("home");
  const [activeModal, setActiveModal] = useState(null);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [accountId, setAccountId] = useState(null);
  const currentAccount = useRef(null);
  const [user, setUser] = useState("");
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [savingName, setSavingName] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authMode, setAuthMode] = useState("signin");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [recovery, setRecovery] = useState(false);

  const [guide, setGuide] = useState(null);
  const explicitLogin = useRef(false);

  const [storage, setStorage] = useState(null);
  const [devices, setDevices] = useState([]);
  const [files, setFiles] = useState([]);
  const [folders, setFolders] = useState([]);
  const [error, setError] = useState("");

  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const inputRef = useRef(null);

  const [fileJobs, setFileJobs] = useState({});
  const [fileErrors, setFileErrors] = useState({});
  const jobIds = useRef(new Set());

  const [pairing, setPairing] = useState(null);
  const [pairingLoading, setPairingLoading] = useState(false);
  const [pairingError, setPairingError] = useState("");
  const [qrFailed, setQrFailed] = useState(false);

  const promptKey = "puffpress-priority-prompt:" + accountId;
  const [dismissedPriority, setDismissedPriority] = useState(null);
  function dismissPriority() {
    setDismissedPriority(promptKey);
    localStorage.setItem(promptKey, "seen");
  }
  const [priorityBusy, setPriorityBusy] = useState(null);
  const [editingDevice, setEditingDevice] = useState(null);
  const [editName, setEditName] = useState("");
  const [editLimit, setEditLimit] = useState("");
  const [editType, setEditType] = useState("laptop");
  const [editBusy, setEditBusy] = useState(false);
  const [removingDeviceId, setRemovingDeviceId] = useState(null);
  const [releaseNotice, setReleaseNotice] = useState("");

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        const nextId = session?.user?.id ?? null;

        if (nextId !== currentAccount.current) {
          setStorage(null);
          setDevices([]);
          setFiles([]);
          setFolders([]);
          setPairing(null);
          setSelectedFile(null);
          setReleaseNotice("");
          setFileJobs({});
          setFileErrors({});
          setName("");
          setNameError("");
          setError("");
          setGuide(null);
          setActiveModal(null);
          setActivePage("home");
        }

        currentAccount.current = nextId;
        setAccountId(nextId);

        const savedName = session?.user?.user_metadata?.display_name;
        setUser(typeof savedName === "string" ? savedName.trim() : "");
        setCheckingAuth(false);

        if (event === "PASSWORD_RECOVERY") {
          setScreen("");
          setRecovery(true);
          setPassword("");
          setShowPassword(false);
          setAuthNotice("");
          setAuthError("");
        }

        if (!nextId) {
          setRecovery(false);
          setShowPassword(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!accountId || !user || recovery) return;

    const key = `puffpress:last-guide-visit:${accountId}`;
    const now = Date.now();
    const lastVisit = Number(localStorage.getItem(key));

    if (!lastVisit) {
      setGuide("first");
    } else if (explicitLogin.current || now - lastVisit >= FOURTEEN_DAYS) {
      setGuide("returning");
    }

    explicitLogin.current = false;
    localStorage.setItem(key, String(now));

    function recordVisit() {
      if (document.visibilityState !== "visible") return;

      const previous = Number(localStorage.getItem(key));
      const time = Date.now();

      if (previous && time - previous >= FOURTEEN_DAYS) {
        setGuide("returning");
      }
      localStorage.setItem(key, String(time));
    }

    document.addEventListener("visibilitychange", recordVisit);
    return () => document.removeEventListener("visibilitychange", recordVisit);
  }, [accountId, user, recovery]);

  const loadData = useCallback(async () => {
    const owner = currentAccount.current;
    if (!owner) return;

    try {
      const [storageData, deviceData, fileData] = await Promise.all([
        getstorage(),
        getDevices(),
        getFiles(),
      ]);

      if (currentAccount.current !== owner) return;
      setStorage(storageData);
      setDevices(deviceData.devices || []);
      setFiles(fileData.files || []);
      setFolders(fileData.folders || []);
      setError("");
    } catch (err) {
      if (currentAccount.current !== owner) return;
      console.error("Loading error:", err);
      setError("Could not refresh your dashboard. Check your connection and retry.");
    }
  }, []);

  useEffect(() => {
    if (!accountId || !user || recovery) return;

    loadData();
    const interval = setInterval(loadData, 15000);
    window.addEventListener("focus", loadData);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", loadData);
    };
  }, [accountId, user, recovery, loadData]);

  function changeAuthMode(mode) {
    setAuthMode(mode);
    setPassword("");
    setShowPassword(false);
    setAuthError("");
    setAuthNotice("");
  }

  async function handleOwnerLogin(event) {
    event.preventDefault();
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError("");
    setAuthNotice("");

    try {
      if (authMode === "forgot") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo: window.location.origin + window.location.pathname }
        );
        if (resetError) throw resetError;
        setAuthNotice("If this email has an account, check your inbox for a reset link.");
        return;
      }

      explicitLogin.current = true;

      if (authMode === "signup") {
        const result = await signUpUser(email.trim(), password);
        if (!result.session) {
          explicitLogin.current = false;
          changeAuthMode("signin");
          setAuthNotice("Check your email and confirm your account before signing in.");
          return;
        }
      } else {
        await loginOwner(email.trim(), password);
      }

      setPassword("");
      setShowPassword(false);
      setAuthMode("signin");
    } catch (err) {
      explicitLogin.current = false;
      setAuthError(err.message || "Could not complete this request. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function saveNewPassword(event) {
    event.preventDefault();
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError("");

    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;

      changeAuthMode("signin");
      setRecovery(false);
    } catch (err) {
      setAuthError(err.message || "Could not update your password. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function enterApp(event) {
    event.preventDefault();
    const displayName = name.trim();
    if (!displayName || savingName) return;

    setSavingName(true);
    setNameError("");

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        data: { display_name: displayName },
      });
      if (updateError) throw updateError;
      setUser(displayName);
    } catch (err) {
      setNameError(err.message || "Could not save your name. Please try again.");
    } finally {
      setSavingName(false);
    }
  }

  async function logout() {
    try {
      await signOutUser();
      setScreen("outro");
      localStorage.removeItem("puffpress_name");
      changeAuthMode("signin");
    } catch (err) {
      alert(err.message || "Sign out failed.");
    }
  }

  function navigate(page) {
    setActivePage(page);
    if (page === "help") setGuide(null);
  }

  async function runFileJob(file, kind) {
    if (jobIds.current.has(file.id)) return;
    jobIds.current.add(file.id);
    const owner = currentAccount.current;

    function progress(percent) {
      if (owner !== currentAccount.current) return;
      setFileJobs(jobs => ({ ...jobs, [file.id]: { kind, percent } }));
    }

    progress(null);
    setFileErrors(errors => ({ ...errors, [file.id]: "" }));

    try {
      if (kind === "delete") {
        await deleteFile(file.id);
      } else if (kind === "restore") {
        await restoreFile(file.id);
      } else if (kind === "purge") {
        await purgeFile(file.id);
      } else {
        const blob = await downloadFile(file.id, progress);
        if (owner !== currentAccount.current) return;

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = file.name || "download.bin";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (err) {
      if (owner === currentAccount.current) {
        setFileErrors(errors => ({ ...errors, [file.id]: err.message }));
      }
    } finally {
      jobIds.current.delete(file.id);
      if (owner === currentAccount.current) {
        if (kind !== "download") await loadData();
        setFileJobs(jobs => {
          const next = { ...jobs };
          delete next[file.id];
          return next;
        });
      }
    }
  }

  async function handlePriority(deviceId, priority, preferred = false) {
    setPriorityBusy(deviceId);
    try {
      await setDevicePriority(deviceId, Number(priority), preferred);
      if (preferred) dismissPriority();
      await loadData();
    } catch (err) {
      alert(err.message || "Could not update priority.");
    } finally {
      setPriorityBusy(null);
    }
  }

  function openDeviceEdit(device) {
    setEditingDevice(device);
    setEditName(device.name);
    setEditLimit(String(Number(device.total_gb) * 1024));
    setEditType(
      device.device_type && device.device_type !== "unknown"
        ? device.device_type
        : "laptop"
    );
    setActiveModal("editDevice");
  }

  async function handleDeviceEdit() {
  if (!editingDevice || !editName.trim() || editBusy) return;

  const limit = Number(editLimit) / 1024;

  if (!Number.isFinite(limit) || limit <= 0) {
    alert("Enter a storage limit greater than zero.");
    return;
  }

  setEditBusy(true);

  try {
    await updateDeviceDetails(
      editingDevice.id,
      editName.trim(),
      editType,
      limit === Number(editingDevice.total_gb) ? undefined : limit
    );

    await loadData();
    setActiveModal(null);
  } catch (err) {
    alert(err.message || "Could not update the device.");
  } finally {
    setEditBusy(false);
  }
}
  const online = devices.filter(device => device.status === "online");

  const availableStorage = online.reduce(
    (sum, device) => sum + Math.max(0, Number(device.free_gb) || 0),
    0
  );
  async function handleUpload() {
    if (isUploading) return;
    setUploadMessage("");

    if (!selectedFile) {
      setUploadMessage("Choose a file to upload.");
      return;
    }
    if (selectedFile.size > Math.floor(availableStorage * 1024 ** 3)) {
      setUploadMessage("Choose a smaller file or connect another device with shared space.");
      return;
    }

    setIsUploading(true);
    try {
      const result = await uploadFile(selectedFile);
      if (result.message !== "File uploaded successfully") {
        throw new Error(result.detail || "Upload failed");
      }
      await loadData();
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = "";
      setActiveModal(null);
    } catch (err) {
      setUploadMessage(
        `${err.message || "Upload interrupted"}. Check your connection and try Upload File again.`
      );
    } finally {
      setIsUploading(false);
    }
  }

  async function handleCreatePairing() {
    if (pairingLoading) return;
    setPairingLoading(true);
    setPairingError("");
    setQrFailed(false);

    try {
      const data = await createPairing();
      if (!data?.pairing_id) throw new Error("Backend did not return a pairing ID.");
      setPairing(data);
      setActiveModal("pair");
    } catch (err) {
      const message = err.message || "Could not generate pairing QR.";
      setPairingError(message);
      if (activeModal !== "pair") alert(message);
    } finally {
      setPairingLoading(false);
    }
  }

  async function handleRemoveDevice(device) {
    const confirmed = window.confirm(
      `Remove "${device.name}" from PuffPress?\n\n` +
      "Removal is blocked if this device still holds file chunks."
    );
    if (!confirmed) return;

    setReleaseNotice("");
    setRemovingDeviceId(device.id);

    try {
      const result = await removeDevice(device.id);
      setReleaseNotice(
        `${result.name} removed. ${formatFileSize(result.released_allocation_bytes)} ` +
        "of shared capacity released. Stored file data at removal: 0 B."
      );
      await loadData();
    } catch (err) {
      alert(err.message || "Device removal failed.");
      await loadData();
    } finally {
      setRemovingDeviceId(null);
    }
  }

  if (screen && !recovery) return <OceanView mode={screen} done={done} />;
  if (checkingAuth) return <p>Checking PuffPress session…</p>;

  const passwordField = (
  <div className="pp-password-field">
    <input
      id="owner-password"
      type={showPassword ? "text" : "password"}
      autoComplete={authMode === "signup" || recovery ? "new-password" : "current-password"}
      value={password}
      onChange={event => setPassword(event.target.value)}
      required
    />

    <button
      type="button"
      className="pp-password-eye"
      aria-label={showPassword ? "Hide password" : "Show password"}
      aria-controls="owner-password"
      title={showPassword ? "Hide password" : "Show password"}
      onClick={() => setShowPassword(value => !value)}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
        {showPassword && <path d="M3 3l18 18" />}
      </svg>
    </button>
  </div>
);

  if (recovery && accountId) {
    return (
      <div className="ocean-page welcome-page">
        <section className="welcome-card sketch-card">
          <div className="tape" />
          <h2>Choose a new password</h2>
          <form onSubmit={saveNewPassword}>
            <label htmlFor="owner-password">New password</label>
            {passwordField}
            {authError && <p role="alert">{authError}</p>}
            <button className="primary-btn" disabled={authBusy}>
              {authBusy ? "Saving…" : "Save password"}
            </button>
          </form>
        </section>
      </div>
    );
  }

  if (!accountId) {
    const forgot = authMode === "forgot";
    const signup = authMode === "signup";

    return (
      <div className="ocean-page welcome-page">
        <section className="welcome-card sketch-card">
          <div className="tape" />
          <div className="mascot">🐡</div>
          <h1>PuffPress</h1>
          <p className="tagline">Your Files, Your Devices, Your Cloud.</p>

          <h2>{forgot ? "Reset your password" : "Welcome to PuffPress"}</h2>
          <p>
            {forgot
              ? "Enter your account email to receive a reset link."
              : signup ? "Create your account" : "Sign in to your cloud"}
          </p>

          <form onSubmit={handleOwnerLogin}>
            <label htmlFor="account-email">Email</label>
            <input
              id="account-email"
              type="email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />

            {!forgot && (
              <>
                <label htmlFor="owner-password">Password</label>
                {passwordField}
              </>
            )}

            {authNotice && <p role="status">{authNotice}</p>}
            {authError && <p role="alert">{authError}</p>}

            <button className="primary-btn" type="submit" disabled={authBusy}>
              {authBusy
                ? "Please wait…"
                : forgot ? "Send reset link" : signup ? "Create Account →" : "Sign In →"}
            </button>

            <div className="pp-auth-links">
  {!signup && (
    <button
      type="button"
      className="auth-mode-button"
      disabled={authBusy}
      onClick={() => changeAuthMode(forgot ? "signin" : "forgot")}
    >
      {forgot ? "Back to sign in" : "Forgot password?"}
    </button>
  )}

  {!forgot && (
    <button
      type="button"
      className="auth-mode-button pp-account-link"
      disabled={authBusy}
      onClick={() => changeAuthMode(signup ? "signin" : "signup")}
    >
      {signup ? "Already have an account? Sign in" : "New here? Sign up"}
    </button>
  )}
</div>
          </form>
        </section>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="ocean-page welcome-page">
        <section className="welcome-card sketch-card">
          <div className="tape" />
          <div className="mascot">🐡</div>
          <h1>PuffPress</h1>
          <p className="tagline">Your Files, Your Devices, Your Cloud.</p>
          <div className="sketch-wave">﹏﹏﹏﹏﹏</div>
          <h2>Welcome aboard!</h2>
          <p>Choose the name you’d like to see on your dashboard.</p>

          <form onSubmit={enterApp}>
            <label htmlFor="username">What should we call you?</label>
            <input
              id="username"
              type="text"
              placeholder="Enter your name"
              autoComplete="nickname"
              value={name}
              onChange={event => setName(event.target.value)}
              maxLength={40}
              required
            />
            {nameError && <p role="alert">{nameError}</p>}
            <button className="primary-btn" disabled={savingName || !name.trim()}>
              {savingName ? "Saving…" : "Enter My PuffPress →"}
            </button>
          </form>
        </section>

        <span className="doodle doodle-one">✧</span>
        <span className="doodle doodle-two">◌</span>
        <span className="doodle doodle-three">✳</span>
        <div className="ocean-floor">﹏﹏﹏﹏﹏﹏﹏﹏</div>
      </div>
    );
  }

  const total = Number(storage?.total_storage) || 0;
  const used = Number(storage?.used_storage) || 0;
  const free = Number(storage?.free_storage) || 0;
  const percent = total > 0 ? Math.min(100, Math.max(0, used / total * 100)) : 0;
  const visualPercent = used > 0 ? Math.max(percent, 3) : 0;
  const localDevice = devices.find(
    device => device.id === localStorage.getItem("puffpress-device-id")
  );

  return (
    <div className="ocean-page dashboard">
      <aside className="notebook-sidebar">
        <div className="spiral-binding" aria-hidden="true">
          {Array.from({ length: 7 }, (_, index) => <span key={index} />)}
        </div>

        <div className="sidebar-brand">
          <span>🐡</span>
          <strong>PuffPress</strong>
          <small>Your little cloud ☁</small>
        </div>

        <nav className="sidebar-links" aria-label="Main navigation">
          {PAGES.map(([page, icon, label]) => (
            <button
              key={page}
              type="button"
              data-page={page}
              className={`sidebar-link ${activePage === page ? "active" : ""}`}
              aria-current={activePage === page ? "page" : undefined}
              onClick={() => navigate(page)}
            >
              <span aria-hidden="true">{icon}</span>
              {label}
            </button>
          ))}
        </nav>

        <div className="sidebar-ocean" aria-hidden="true"><Trim side /></div>
      </aside>

      <header className="topbar">
        <div className="brand brand-with-greeting">
          <span className="brand-fish">🐡</span>
          <div className="brand-copy">
            <span>PuffPress</span>
            {activePage === "home" && (
              <small>Hi, {user}! 👋 Your files, your devices, your cloud.</small>
            )}
          </div>
        </div>

        <div className="pp-profile-tools">
          <DeviceConnection
            device={localDevice}
            onPair={handleCreatePairing}
            pairingLoading={pairingLoading}
          />
          <button
            className="profile"
            aria-label={`Open profile for ${user}`}
            type="button"
            onClick={() => setActiveModal("profile")}
          >
            <span className="avatar">{user.charAt(0).toUpperCase()}</span>
            <span className="pp-profile-name">{user}</span>
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        {accountId && devices.length >= 2 && dismissedPriority !== promptKey &&
          !localStorage.getItem(promptKey) && <section className="upload-preference" aria-labelledby="upload-preference-title">
            <h3 id="upload-preference-title">Where should new uploads go first?</h3>
            <p>Choose a device you usually keep online. PuffPress tries to store new files there first when it has enough shared space. You can change this in Devices.</p>
            <div className="upload-preference-actions">
              {devices.map(device => (
                <button type="button" className="primary-btn" key={device.id} disabled={Boolean(priorityBusy)}
                  onClick={() => handlePriority(device.id, 1, true)}>Use {device.name} first</button>
              ))}
              <button type="button" className="upload-preference-later" disabled={Boolean(priorityBusy)}
                onClick={dismissPriority}>Decide later</button>
            </div>
          </section>}
        {!activeModal && <HelpBot page={activePage} />}

        {error && (
          <p role="alert">
            {error} <button type="button" onClick={loadData}>Retry</button>
          </p>
        )}

        {activePage === "home" && (
          <>
            <section className="overview-grid">
              <div className="sketch-card storage-card">
                <div className="tape" />
                <div className="card-heading">
                  <h2>▤ Your Storage</h2>
                  <span className="storage-value">
                    {formatStorage(used)} / {formatStorage(total)}
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${visualPercent}%`,
                      background: "#59B7D9",
                      transition: "width 0.4s ease",
                    }}
                  />
                </div>
                <div className="storage-labels">
                  <span>{formatStorage(used)} used</span>
                  <span>{formatStorage(free)} free</span>
                </div>
              </div>

              <button
                type="button"
                className="sketch-card devices-summary"
                onClick={() => navigate("devices")}
              >
                <span className="device-symbol">⌁</span>
                <span>
                  <strong>Connected Devices</strong>
                  <small>{devices.length} paired · {online.length} online</small>
                </span>
                <span className="device-count">{devices.length}</span>
              </button>
            </section>

            <section className="bubble-section">
              <p className="section-caption">What would you like to do?</p>
              <div className="bubble-actions">
                <button
                  className="action-bubble bubble-blue"
                  type="button"
                  onClick={() => {
                    setUploadMessage("");
                    setActiveModal("upload");
                  }}
                >
                  <span className="bubble-icon">☁</span>
                  <strong>Upload</strong>
                  <small>Add a file</small>
                </button>

                <button
                  className="action-bubble bubble-lavender"
                  type="button"
                  onClick={() => navigate("files")}
                >
                  <span className="bubble-icon">▱</span>
                  <strong>My Files</strong>
                  <small>View files</small>
                </button>

                <button
                  className="action-bubble bubble-mint"
                  type="button"
                  onClick={handleCreatePairing}
                  disabled={pairingLoading}
                >
                  <span className="bubble-icon">▦</span>
                  <strong>Add Device</strong>
                  <small>{pairingLoading ? "Generating…" : "Pair with QR"}</small>
                </button>
              </div>
            </section>
          </>
        )}

        {activePage === "files" && (
          <section id="my-files" className="sketch-card files-card">
            <div className="tape tape-right" />
            <div className="card-heading">
              <h2>📁 My Files</h2>
              <span className="file-count">
                {files.filter(file => file.status === "ready").length} files
              </span>
            </div>
            <FileList
              files={files}
              folders={folders}
              devices={devices}
              jobs={fileJobs}
              errors={fileErrors}
              runJob={runFileJob}
              reload={loadData}
              formatSize={formatFileSize}
            />
          </section>
        )}

        {activePage === "devices" && (
          <section className="sketch-card files-card">
            <div className="tape" />
            <div className="card-heading">
              <h2>⌁ My Devices</h2>
              <span className="file-count">
                {devices.length} paired · {online.length} online
              </span>
            </div>

            <p className="device-priority-note">
              Lower numbers go first for new uploads. Choose 1 to make a device your first choice.
              PuffPress tries online devices with enough shared space.
            </p>

            {releaseNotice && <p role="status">{releaseNotice}</p>}

            {devices.length === 0 ? (
              <div className="empty-state">
                <span><svg aria-hidden="true" width="1em" height="1em" style={{verticalAlign:"middle"}} viewBox="0 0 64 64" stroke="#287b9d" strokeWidth="2.6" fill="none"><SeaLife kind="shell" /></svg></span>
                <p>No devices yet. Use the mint Add Device bubble on Home.</p>
              </div>
            ) : (
              <div className="device-page-list">
                {devices.map(device => {
                  const capacity = Math.round(device.total_gb * 1024 ** 3);
                  const unused = Math.max(0, capacity - device.used_bytes);
                  const icons = { laptop: "💻", phone: "📱", tablet: "📲" };

                  return (
                    <div className="modal-device" key={device.id}>
                      <span aria-hidden="true">{icons[device.device_type] || "🖥️"}</span>
                      <div>
                        <strong>{device.name}</strong>
                        <small className="saved-device-priority">
                          {Number(device.priority) === 1 ? "★ First choice" : "Upload priority " + (device.priority ?? 3)}
                        </small>
                        <small>
                          {device.status} · Shared capacity: {formatFileSize(capacity)}
                        </small>
                        <small>
                          File data stored: {formatFileSize(device.used_bytes)} ·
                          {" "}Unused allocation: {formatFileSize(unused)}
                        </small>
                      </div>

                      <label className="priority-field">
                        <small>Edit priority</small>
                        <select
                          aria-label={`Priority for ${device.name}`}
                          value={device.priority ?? 3}
                          disabled={Boolean(priorityBusy)}
                          onChange={event => handlePriority(device.id, event.target.value, event.target.value === "1")}
                        >
                          {[1, 2, 3, 4, 5].map(level => (
                            <option key={level} value={level}>
                              {level === 1 ? "1 · Highest" : level === 5 ? "5 · Lowest" : level}
                            </option>
                          ))}
                        </select>
                      </label>

                      <button
                        type="button"
                        className="icon-button"
                        title="Edit device"
                        aria-label={`Edit ${device.name}`}
                        onClick={() => openDeviceEdit(device)}
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        className="icon-button delete-button device-remove-button"
                        title={`Remove ${device.name}`}
                        aria-label={`Remove ${device.name}`}
                        disabled={removingDeviceId !== null}
                        onClick={() => handleRemoveDevice(device)}
                      >
                        {removingDeviceId === device.id ? "…" : "×"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activePage === "help" && (
          <section className="pp-help-article" aria-labelledby="help-title">
            <h2 id="help-title">What is PuffPress?</h2>
            <p>
              PuffPress lets you store files using spare space on your own devices.
              For example, upload a photo from your phone and store it on your
              connected laptop.
            </p>
            <h3>Getting started</h3>
            <ol>
              {GUIDE_STEPS.map(({ title, text, clip }) => (
                <li key={title}>
                  <strong>{title}</strong>
                  <p>{text}</p>
                  {clip && (
                    <details>
                      <summary>Watch clip</summary>
                      <video controls preload="none" aria-label={title} src={clip} />
                    </details>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}

        <div className="bottom-doodles" aria-hidden="true">
          <span><svg width="3em" height="1em" viewBox="0 0 75 25" style={{verticalAlign:"middle"}}><path d="M2 13q6-7 12 0t12 0t12 0t12 0t12 0t11 0" stroke="currentColor" strokeWidth="1.8" fill="none"/></svg></span><span><Trim page={activePage} /></span><span><svg width="3em" height="1em" viewBox="0 0 75 25" style={{verticalAlign:"middle"}}><path d="M2 13q6-7 12 0t12 0t12 0t12 0t12 0t11 0" stroke="currentColor" strokeWidth="1.8" fill="none"/></svg></span>
        </div>
      </main>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {PAGES.map(([page, icon, label]) => (
          <button
            key={page}
            type="button"
            data-page={page}
            className={activePage === page ? "active" : ""}
            aria-current={activePage === page ? "page" : undefined}
            onClick={() => navigate(page)}
          >
            <span aria-hidden="true">{icon}</span>
            <small>{label}</small>
          </button>
        ))}
      </nav>

      {guide && !activeModal && activePage !== "help" && (
        <aside className="pp-guide-tip" aria-label="Getting started">
          <strong>{guide === "first" ? "Welcome to PuffPress" : "Welcome back"}</strong>
          <p>Open Help for a quick walkthrough of pairing, uploading, and downloading.</p>
          <button className="primary-btn" type="button" onClick={() => navigate("help")}>
            Open guide
          </button>
          <button
          type="button"
          className="pp-guide-dismiss"
        onClick={() => setGuide(null)}
      >
          Dismiss
        </button>
        </aside>
      )}

      {activeModal && (
        <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
          <section
            className="sketch-card modal-card"
            role="dialog"
            aria-modal="true"
            aria-label="PuffPress dialog"
            onClick={event => event.stopPropagation()}
          >
            <button
              className="modal-close"
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Close"
            >
              ×
            </button>
            <div className="tape" />

            {activeModal === "upload" && (
              <>
                <h2>☁ Upload a File</h2>
                <p>Add something to your little cloud.</p>

                {error ? (
                  <p role="alert">
                    Could not refresh storage.{" "}
                    <button type="button" onClick={loadData}>Retry</button>
                  </p>
                ) : !online.length && storage ? (
                  <p role="status">
                    Connect a storage device before uploading.{" "}
                    <button
                      className="pp-manage-devices"
                      type="button"
                      onClick={() => {
                        setActiveModal(null);
                        navigate(devices.length ? "devices" : "home");
                      }}
                    >
                      Manage devices
                    </button>
                  </p>
                ) : null}

                {uploadMessage && <p role="alert">{uploadMessage}</p>}

                <label className="upload-zone">
                  <span>☁ ↑</span>
                  <strong>{selectedFile ? selectedFile.name : "Choose your file"}</strong>
                  <small>Available storage: {formatStorage(availableStorage)}</small>
                  <small>Upload limit: {formatStorage(availableStorage)} remaining on online devices</small>
                  <input
                    type="file"
                    ref={inputRef}
                    onChange={event => setSelectedFile(event.target.files?.[0] || null)}
                  />
                </label>

                <button
                  type="button"
                  className="primary-btn"
                  onClick={handleUpload}
                  disabled={isUploading || !online.length || Boolean(error)}
                >
                  {isUploading ? "Uploading…" : "Upload File"}
                </button>
              </>
            )}

            {activeModal === "editDevice" && (
              <div className="edit-device-fields">
                <h2>✎ Edit Device</h2>
                <label htmlFor="edit-device-name">Device Name</label>
                <input
                  id="edit-device-name"
                  type="text"
                  value={editName}
                  maxLength={50}
                  onChange={event => setEditName(event.target.value)}
                />
                <label htmlFor="edit-limit">Shared storage limit (MB)</label>
<div className="pp-limit-field">
  <input
    id="edit-limit"
    type="number"
    min="0"
    step="any"
    inputMode="decimal"
    value={editLimit}
    onChange={event => setEditLimit(event.target.value)}
  />

  <div className="pp-limit-arrows">
    <button
      type="button"
      aria-label="Increase limit by 1 MB"
      onClick={() => setEditLimit(value => String(Number(value) + 1))}
    >
      ▴
    </button>
    <button
      type="button"
      aria-label="Decrease limit by 1 MB"
      disabled={Number(editLimit) <= 1}
      onClick={() => setEditLimit(value => String(Number(value) - 1))}
    >
      ▾
    </button>
  </div>
</div>
<small>
  Currently used: {formatFileSize(editingDevice?.used_bytes)}
</small>
                <label htmlFor="edit-device-type">Device Type</label>
                <select
                  id="edit-device-type"
                  value={editType}
                  onChange={event => setEditType(event.target.value)}
                >
                  <option value="laptop">Laptop / PC</option>
                  <option value="phone">Phone</option>
                  <option value="tablet">Tablet</option>
                </select>

                <button
                  type="button"
                  className="primary-btn"
                  disabled={editBusy || !editName.trim()}
                  onClick={handleDeviceEdit}
                >
                  {editBusy ? "Saving…" : "Save Changes"}
                </button>
              </div>
            )}

            {activeModal === "pair" && (
              <>
                <h2>🐡 Pair a Device</h2>
                <p>Scan the QR code on another device or open the pairing page on this device.</p>

                {pairing?.pairing_id && (
                  <div className="pp-pair-preview">
                    {pairing.qr_image ? (
                      <img
                        src={pairing.qr_image}
                        alt="Device pairing QR"
                        onLoad={() => setQrFailed(false)}
                        onError={() => setQrFailed(true)}
                      />
                    ) : (
                      <p role="alert">QR image missing from backend response.</p>
                    )}
                    {qrFailed && <p role="alert">QR image failed to load.</p>}

                    <PairCode key={pairing.pairing_id} code={pairing.passcode} />
                    <a
                      href={`/pair.html#pairing_id=${encodeURIComponent(pairing.pairing_id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Pair This Device
                    </a>
                  </div>
                )}

                <p>Code expires after 5 minutes.</p>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={handleCreatePairing}
                  disabled={pairingLoading}
                >
                  {pairingLoading ? "Generating…" : "Generate New Code"}
                </button>
                {pairingError && <p role="alert">{pairingError}</p>}
              </>
            )}

            {activeModal === "profile" && (
              <>
                <div className="mascot">🐡</div>
                <h2>Hello, {user}!</h2>
                <p>Welcome to your little cloud.</p>
                <button type="button" className="primary-btn" onClick={logout}>
                  Leave Dashboard
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
function SeaLife({kind}) {
  const eye = (x,y) => <circle cx={x} cy={y} r="2.3" stroke="none" fill="#16476b"/>;
  switch (kind) {
    case "files": return <>
      <path d="M15 34c-6 11 9 14 1 23m10-22c-7 8 6 13 0 20m12-20c6 10-7 14 0 24m10-25c-6 9 8 12 0 19" stroke="#378dc8" fill="none"/>
      <path fill="#86c8ff" d="M8 33C9-2 55-2 56 33q-5 10-12 3-6 9-12 1-7 8-12-1-8 7-12-3Z"/>
      <path d="M16 22q3-7 11-9" fill="none" stroke="white"/>
      {eye(24,26)}{eye(40,26)}<path fill="none" d="M29 30q3 4 6 0"/>
    </>;
    case "devices": return <>
      <path fill="#86dace" d="M27 21Q16 4 8 14L17 28 4 32 16 37Q4 53 12 52L28 44Q49 67 49 51L42 39Q36 33 42 24Q54 4 42 7Z"/>
      <circle cx="51" cy="30" r="10" fill="#a3eadc"/>{eye(55,27)}
      <ellipse cx="28" cy="32" rx="20" ry="16" fill="#40aeb8"/>
      <path fill="#a4edde" d="m20 29 8-6 9 5-1 9-9 4-8-5Z"/>
      <path fill="none" d="m28 23 1-7m8 12 8-3m-9 12 8 4m-17 0-2 6m-6-11-9 2m10-9-9-5"/>
    </>;
    case "help": return <>
      <path fill="#99d9fa" d="M27 18Q33-9 39 18Q40 22 46 21Q72 19 51 35Q46 38 49 44Q57 67 37 52Q32 47 27 52Q6 67 15 43Q17 38 12 35Q-8 19 18 21Q25 22 27 18Z"/>
      {eye(25,32)}{eye(39,32)}<path d="M29 37q3 4 6 0" fill="none"/>
      <g fill="white" stroke="none"><circle cx="32" cy="17" r="2"/><circle cx="15" cy="28" r="2"/><circle cx="49" cy="28" r="2"/><circle cx="21" cy="46" r="2"/><circle cx="43" cy="46" r="2"/></g>
    </>;
    case "shell": return <>
      <path fill="#cdeafa" d="M25 46 18 54Q32 60 46 54L39 46Z"/>
      <path fill="#edfaff" d="M26 51Q2 36 4 25Q5 19 11 19Q10 11 20 12Q24 5 32 9Q42 5 45 12Q54 11 54 19Q62 20 60 29Q57 40 38 51Q32 55 26 51Z"/>
      <path fill="none" stroke="#559cca" d="M11 20Q16 34 27 47M20 13 29 46M32 10V46M45 13 35 46M54 20Q48 35 38 47"/>
    </>;
    default: return <>
      <path fill="#52acd6" d="M22 25Q-2 5 7 32Q-2 58 22 39M24 20Q36 1 43 19M24 44Q35 61 43 45"/>
      <path fill="#8fddf5" d="M15 32Q31 1 59 29Q62 32 59 35Q32 63 15 32Z"/>
      <path fill="#daf7ff" d="M35 29q-17-6-6 9l6-2Z"/>
      {eye(48,29)}<path d="M47 36q3 3 6-1" fill="none"/>
    </>;
  }
}


function Trim({page,side=false}) {
  return <svg width={side ? 112 : 102} height="1em" viewBox="0 0 160 40" style={{verticalAlign:"middle"}} stroke="#287b9d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none">
    {side ? <>
      <g transform="translate(0 6) scale(.42)"><SeaLife kind="help"/></g>
      <g transform="translate(35 0) scale(.55)"><SeaLife kind="home"/></g>
      <g transform="translate(122 8) scale(-.54 .54)"><SeaLife kind="home"/></g>
      <g transform="translate(132 4) scale(.42)"><SeaLife kind="help"/></g>
      <circle cx="80" cy="12" r="3"/><circle cx="85" cy="23" r="1"/>
    </> : <>
      <circle cx="30" cy="25" r="4"/><circle cx="40" cy="10" r="2"/>
      <g transform="translate(60 0) scale(.625)"><SeaLife kind={page}/></g>
      <circle cx="122" cy="13" r="4"/><circle cx="132" cy="29" r="2"/>
    </>}
  </svg>;
}
