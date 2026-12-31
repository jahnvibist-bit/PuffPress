import { Puffy } from "../Puffy.jsx";
import { useRef, useState } from "react";
import "./ResponsiveHelp.css";
import "./FishAndFolders.css";

const topics = {
  intro: {
    label: "What is PuffPress?",
    answer:
      "PuffPress lets you store files using spare space on your own devices. For example, your phone can upload a photo into space shared by your laptop. Open Help for the Getting Started guide.",
  },

  reclaim: {
    label: "Will I get my storage back?",
    answer:
      "Do you mean the space used by a deleted file, or the storage you allocated to a device? Choose one below.",
    choices: ["cleanup", "remove"],
  },

  cleanup: {
    label: "After deleting a file",
    answer:
      "Moving a file to Recently Deleted keeps its parts so you can restore it. To free the used space, open My Files → Recently Deleted → Delete permanently. The space becomes available as the devices remove those parts.",
    choices: ["offlineCleanup", "restore"],
  },

  offlineCleanup: {
    label: "What if that device is offline?",
    answer:
      "If you already chose Delete permanently, open PuffPress on the device that was offline, connect it using the switch beside your name, and leave its dashboard open. Its space becomes available after cleanup finishes.",
    choices: ["connect", "space"],
  },

  remove: {
    label: "After removing a device",
    answer:
      "Removing an empty device stops it from sharing its allocation. For example, if your phone shared 2 GB, removing it reduces your PuffPress capacity by 2 GB. If it still holds file parts, PuffPress blocks removal. Check the file locations before deciding what to delete.",
    choices: ["location", "cleanup"],
  },

  location: {
    label: "Where is my file stored?",
    answer:
      "Open My Files, find your file, and expand “Where is this file stored?” You’ll see the devices holding its parts. On a browser-paired device, those parts are kept in PuffPress’s browser storage. The file details show the exact device names for your file.",
    choices: ["download", "search"],
  },

  space: {
    label: "How much space can I use?",
    answer:
      "On Home, Your Storage shows the capacity shared by your devices. To check how much you can upload right now, open Upload. It shows the available space on devices that are currently online.",
    choices: ["upload", "reclaim"],
  },

  pair: {
    label: "How do I add a device?",
    answer:
      "On Home, tap Add Device. Scan the QR code on the device sharing space, or choose Pair This Device. Give the device a name, choose its storage limit, then connect it from its dashboard.",
    choices: ["connect", "network"],
  },

  connect: {
    label: "How do I reconnect?",
    answer:
      "Open PuffPress on the paired device and tap Disconnected beside your name. Keep the dashboard open while sharing storage. If it says another tab is connected, disconnect from that tab first.",
    choices: ["pair", "download"],
  },

  network: {
    label: "Can I use mobile data?",
    answer:
      "For a local laptop demo, connect both devices to the same Wi-Fi and open the laptop’s Network URL on the phone. Across different networks, both devices need a reachable PuffPress backend.",
    choices: ["connect", "pair"],
  },

  upload: {
    label: "How do I upload?",
    answer:
      "Connect a device that has available shared space. On Home, tap Upload, choose your file, then tap Upload File. If it fails, compare the file size with the available space shown in the upload window.",
    choices: ["space", "connect", "location"],
  },

  download: {
    label: "Why won’t my file download?",
    answer:
      "Open My Files and expand the file’s storage details. Download needs an online copy of every required part. If one device holds the whole file, that device alone can be enough. Reconnect the device holding any missing parts, then choose Download.",
    choices: ["location", "connect"],
  },

  restore: {
    label: "Can I restore a deleted file?",
    answer:
      "Open My Files → Recently Deleted. Find the file and choose Restore. If you already chose Delete permanently, PuffPress can’t restore it from there.",
    choices: ["search", "cleanup"],
  },

  folder: {
    label: "How do folders work?",
    answer:
      "Open My Files and choose New folder. Use a folder’s ⋯ menu to rename or delete it. To move a file, open the file’s ⋯ menu and choose the destination folder.",
    choices: ["search", "location"],
  },

  search: {
    label: "How do I find a file?",
    answer:
      "Open My Files and type part of the filename into Search. If you moved the file to Recently Deleted, open that section to find or restore it.",
    choices: ["location", "restore"],
  },

  priority: {
    label: "What is device priority?",
    answer:
      "Priority 1 is highest. On a new upload, PuffPress first tries the highest-ranked online device with enough space. Changing priority affects future uploads. You can see where an existing file is stored in My Files.",
    choices: ["location", "upload"],
  },

  account: {
    label: "How do I sign in?",
    answer:
      "Enter your account email and password on the sign-in screen. For a new account, choose New here? Sign up. Once you save your display name, PuffPress remembers it for that account.",
    choices: ["password", "intro"],
  },

  password: {
    label: "I forgot my password",
    answer:
      "On the sign-in screen, tap Forgot password?, enter your account email, and request the reset link. Open the link from your inbox and choose a new password.",
    choices: ["account"],
  },

  unknown: {
    label: "Help me choose",
    answer:
      "I’m not sure which PuffPress action you mean. Are you asking about a file, a device, or storage space?",
    choices: ["location", "connect", "reclaim", "upload"],
  },
};

const pageSuggestions = {
  home: ["intro", "upload", "reclaim"],
  files: ["location", "download", "restore"],
  devices: ["connect", "remove", "space"],
  help: ["pair", "location", "reclaim"],
};

function chooseTopic(raw, previous) {
  const question = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\b(stoatge|stoarge|storge|storag)\b/g, "storage")
    .replace(/\b(wapis|wapas|vapas|waapas)\b/g, "back");

  const has = pattern => pattern.test(question);

  const file = has(/\b(file|files|photo|photos|document|pdf|image|video|data)\b/);
  const device = has(/\b(device|phone|laptop|tablet|pc)\b/);
  const deleted = has(/\b(delete|deleted|deleting|deletion|hata|hataya|hatane|remove|removed|removing|purge)\b/);
  const space = has(/\b(storage|space|capacity|jagah|memory|gb|mb)\b/);
  const offline = has(/\b(offline|band|off|disconnected)\b/);
  const returning = has(/\b(return|returned|back|reclaim|release|released|milegi|milega|recover)\b/);
  const storageContext = ["reclaim", "cleanup", "remove", "offlineCleanup"].includes(previous);

  if (!question) return "unknown";

  if (
    has(/\b(password|passw?ord)\b/) &&
    has(/\b(reset|forgot|forget|bhul|bhool)\b/)
  ) {
    return "password";
  }

  if (
    (has(/\b(restore|recover|undo)\b/) && !space) ||
    (file && returning && !space && deleted)
  ) {
    return "restore";
  }

  if (
    offline &&
    (previous === "cleanup" || previous === "offlineCleanup" || (deleted && file))
  ) {
    return "offlineCleanup";
  }

  if (device && deleted && !file) return "remove";
  if (has(/\b(folder|folders)\b/) && !space) return "folder";

  if (
    (deleted && (file || space || storageContext)) ||
    has(/\b(permanent|permanently|trash|recently deleted)\b/)
  ) {
    return "cleanup";
  }

  if (space && returning) return "reclaim";

  if (has(/\b(download|downlod|retrieve)\b/) || (offline && previous === "download")) {
    return "download";
  }

  if (has(/\b(upload|uplod|uploading)\b/)) return "upload";

  if (
    has(/\b(where|kaha|kahan|kidhar|kis device)\b/) &&
    (file || has(/\b(stored|saved|save|store|gayi|gaya)\b/))
  ) {
    return "location";
  }

  if (has(/\b(search|find|dhundu|dhundna)\b/) && file) return "search";
  if (has(/\b(priority|replica)\b/)) return "priority";
  if (has(/\b(wifi|wi fi|hotspot|mobile data|localhost)\b/)) return "network";
  if (has(/\b(pair|pairing|qr|scan|add device|jodna)\b/)) return "pair";
  if (offline || has(/\b(connect|reconnect|disconnect|toggle)\b/)) return "connect";

  if (space && has(/\b(free|available|left|limit|kitni|kitna|full|remaining)\b/)) {
    return "space";
  }

  if (has(/\b(login|sign in|sign up|signup|log in|display name)\b/)) {
    return "account";
  }

  if (has(/\b(what is puffpress|puffpress kya|getting started|how does puffpress work)\b/)) {
    return "intro";
  }

  return "unknown";
}

export default function HelpBot({ page }) {
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const [query, setQuery] = useState("");
  const [conversation, setConversation] = useState([]);

  const latest = conversation[conversation.length - 1];
  const choices = latest
    ? topics[latest.topic].choices || []
    : pageSuggestions[page] || pageSuggestions.home;

  function addAnswer(question, topic) {
    setConversation(previous => [
      ...previous.slice(-3),
      { question, topic },
    ]);
    setQuery("");
  }

  function ask(event) {
    event.preventDefault();
    const question = query.trim();
    if (!question) return;

    addAnswer(question, chooseTopic(question, latest?.topic));
  }

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <aside
      className="pp-guide pp-floating"
      onKeyDown={event => {
        if (open && event.key === "Escape") close();
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="pp-fish"
        aria-expanded={open}
        aria-label={open ? "Close help" : "Ask Puffy"}
        title={open ? "Close help" : "Ask Puffy"}
        onClick={() => {
          setSeen(true);
          if (open) close();
          else setOpen(true);
        }}
      >
        <Puffy />
        {!seen && <small>Ask Puffy</small>}
      </button>

      {open && (
        <section aria-label="PuffPress help">
          <header className="pp-chat-header">
  <strong>Ask Puffy</strong>
  <button
    type="button"
    className="pp-chat-close"
    onClick={close}
    aria-label="Close Puffy chat"
    title="Close chat"
  >
    ×
  </button>
</header>

          <div role="log" aria-label="Conversation with Puffy">
            {conversation.map((turn, index) => (
              <div key={`${index}-${turn.question}`}>
                <p><strong>You:</strong> {turn.question}</p>
                <p><strong>Puffy:</strong> {topics[turn.topic].answer}</p>
              </div>
            ))}
          </div>

          <div>
            {choices.map(id => (
              <button
                key={id}
                type="button"
                onClick={() => addAnswer(topics[id].label, id)}
              >
                {topics[id].label}
              </button>
            ))}
          </div>

          <form onSubmit={ask}>
            <label>
              Ask about PuffPress
              <input
                autoFocus
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="e.g. meri photo kidhar gayi?"
                maxLength={400}
              />
            </label>
            <button type="submit" disabled={!query.trim()}>
              Ask
            </button>
          </form>
        </section>
      )}
    </aside>
  );
}