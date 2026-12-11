"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { API_BASE_URL, apiRequest, getToken, mediaUrl } from "@/lib/api";
import KarmaLogLayout from "./KarmaLogLayout";
import KarmaIcon from "@/components/karma-icon";
import {
  Bot,
  Camera,
  Check,
  ClipboardList,
  Dog,
  FileText,
  House,
  MapPin,
  PawPrint,
  Phone,
  Siren,
  Star,
} from "lucide-react";

type Section = "animal" | "rescue" | "adopt" | "history";
type FileItem = { file: File; url: string };

type HistoryRecord = {
  activity_type?: string;
  activity?: string;
  title?: string;
  karma_points?: number;
  karma?: number;
  date?: string;
  created_at?: string;
  details?: string;
  description?: string;
  location?: string;
  status?: string;
};

type AdoptionAnimal = {
  id?: number;
  animal_name?: string;
  animal_type?: string;
  details?: string;
  description?: string;
  location?: string;
  contact?: string;
  photo_path?: string;
};

const API = {
  feed: `${API_BASE_URL}/api/animals/feed`,
  rescue: `${API_BASE_URL}/api/animals/rescue`,
  adopt: `${API_BASE_URL}/api/animals/adopt`,
  history: `${API_BASE_URL}/api/animals/history`,
};

const SECTION_CONTENT: Record<Section, { title: string; description: string }> = {
  animal: {
    title: "Feed an Animal",
    description:
      "Show compassion by feeding a stray animal or bird and make a meaningful difference in their day.",
  },
  rescue: {
    title: "Rescue & Report",
    description:
      "Report an injured, trapped, or abandoned animal and help connect them with timely assistance.",
  },
  adopt: {
    title: "Adopt / Help a Stray",
    description: "Help a stray find a safe home or discover animals waiting for adoption.",
  },
  history: {
    title: "Animal History",
    description: "View your animal-care activities and earned Karma.",
  },
};

const MENU: { id: Section; icon: string; label: string }[] = [
  { id: "animal", icon: "dog", label: "Feed an Animal" },
  { id: "rescue", icon: "ambulance", label: "Rescue & Report" },
  { id: "adopt", icon: "house", label: "Adopt / Help a Stray" },
  { id: "history", icon: "scroll", label: "Animal History" },
];

function validateFile(file: File, allowVideo = false): boolean {
  const allowed = allowVideo
    ? ["image/jpeg", "image/png", "image/jpg", "video/mp4"]
    : ["image/jpeg", "image/png", "image/jpg"];

  if (!allowed.includes(file.type)) {
    window.alert(allowVideo ? "Upload JPG, PNG or MP4 files only." : "Upload JPG or PNG images only.");
    return false;
  }

  const maxSize = allowVideo ? 20 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxSize) {
    window.alert(`File size cannot exceed ${allowVideo ? "20" : "10"} MB.`);
    return false;
  }

  return true;
}

export default function JeevaDashboard() {
  const [section, setSection] = useState<Section>("animal");
  const [karmaTotal, setKarmaTotal] = useState(0);

  // Feed
  const [feedFiles, setFeedFiles] = useState<FileItem[]>([]);
  const [feedLocation, setFeedLocation] = useState("");
  const [feedStatus, setFeedStatus] = useState("");
  const [feedCoords, setFeedCoords] = useState<{ lat: number | null; lon: number | null }>({
    lat: null,
    lon: null,
  });
  const [animalType, setAnimalType] = useState("");
  const [feedDescription, setFeedDescription] = useState("");
  const [aiStatus, setAiStatus] = useState("Waiting");
  const [feedSubmitting, setFeedSubmitting] = useState(false);
  const [feedSuccess, setFeedSuccess] = useState(false);

  // Rescue
  const [rescueFile, setRescueFile] = useState<FileItem | null>(null);
  const [rescueLocation, setRescueLocation] = useState("");
  const [rescueStatus, setRescueStatus] = useState("");
  const [rescueCoords, setRescueCoords] = useState<{ lat: number | null; lon: number | null }>({
    lat: null,
    lon: null,
  });
  const [rescueDescription, setRescueDescription] = useState("");
  const [priority, setPriority] = useState("normal");
  const [reportStatus, setReportStatus] = useState("Draft");
  const [reportStatusText, setReportStatusText] =
    useState("Your report will appear as Submitted after sending.");
  const [rescueSubmitting, setRescueSubmitting] = useState(false);
  const [rescueSuccess, setRescueSuccess] = useState(false);

  // Adoption
  const [adoptTab, setAdoptTab] = useState<"list" | "find">("list");
  const [adoptFile, setAdoptFile] = useState<FileItem | null>(null);
  const [adoptCoords, setAdoptCoords] = useState<{ lat: number | null; lon: number | null }>({
    lat: null,
    lon: null,
  });
  const [adoptLocation, setAdoptLocation] = useState("");
  const [adoptStatus, setAdoptStatus] = useState("");
  const [adoptValues, setAdoptValues] = useState({
    name: "",
    type: "",
    age: "",
    gender: "",
    details: "",
    contact: "",
  });
  const [adoptSubmitting, setAdoptSubmitting] = useState(false);
  const [adoptSuccess, setAdoptSuccess] = useState(false);
  const [animals, setAnimals] = useState<AdoptionAnimal[]>([]);
  const [animalsLoading, setAnimalsLoading] = useState(false);
  const [animalsError, setAnimalsError] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [adoptionRequestStatus, setAdoptionRequestStatus] = useState("Not Started");
  const [adoptionStatusText, setAdoptionStatusText] = useState("No adoption request started.");

  // History
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const feedInputRef = useRef<HTMLInputElement>(null);
  const rescueInputRef = useRef<HTMLInputElement>(null);
  const adoptInputRef = useRef<HTMLInputElement>(null);

  const content = SECTION_CONTENT[section];

  const authHeaders = (): Record<string, string> => {
    const token = getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  useEffect(() => {
    return () => {
      feedFiles.forEach((item) => URL.revokeObjectURL(item.url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedFiles]);

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showSection = (next: Section) => {
    setSection(next);
    if (next === "history") loadHistory();
    if (next === "adopt" && adoptTab === "find") loadAnimals();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const locate = (
    setText: (value: string) => void,
    setStatus: (value: string) => void,
    onSuccess: (lat: number, lon: number) => void,
  ) => {
    if (!navigator.geolocation) {
      setStatus("Geolocation is not supported by your browser.");
      return;
    }

    setStatus("Getting your location…");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        setText(`Latitude: ${lat.toFixed(6)}, Longitude: ${lon.toFixed(6)}`);
        onSuccess(lat, lon);
        setStatus("Location detected successfully.");
      },
      () => setStatus("Unable to get location. Please allow location access."),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };

  const handleFeedFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length > 5) window.alert("You can upload up to 5 files.");

    const valid = files
      .slice(0, 5)
      .filter((file) => validateFile(file, true))
      .map((file) => ({ file, url: URL.createObjectURL(file) }));

    setFeedFiles(valid);
    setAiStatus(valid.length ? "Ready" : "Waiting");
  };

  const removeFeedFile = (url: string) => {
    URL.revokeObjectURL(url);
    setFeedFiles((items) => items.filter((item) => item.url !== url));
    if (feedInputRef.current) feedInputRef.current.value = "";
  };

  const submitFeed = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!feedFiles.length) return window.alert("Please upload a photo or video as proof.");
    if (!feedLocation) return window.alert("Please enter the feeding location.");
    if (!animalType.trim()) return window.alert("Please enter the animal type.");
    if (!feedDescription.trim()) return window.alert("Please describe your feeding activity.");

    const formData = new FormData();
    feedFiles.forEach((item) => formData.append("proof_media", item.file, item.file.name));
    formData.append("animal_type", animalType.trim());
    formData.append("location", feedLocation.trim());
    formData.append("description", feedDescription.trim());
    if (feedCoords.lat !== null) formData.append("latitude", String(feedCoords.lat));
    if (feedCoords.lon !== null) formData.append("longitude", String(feedCoords.lon));

    setFeedSubmitting(true);
    setAiStatus("Submitting");

    try {
      const saved = await apiRequest<{ status?: string; karma_points?: number }>(API.feed, {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });

      setFeedSuccess(true);
      setAiStatus(saved.status || "Pending");
      setFeedFiles([]);
      setAnimalType("");
      setFeedDescription("");
      setFeedLocation("");
      setFeedStatus("");
      setFeedCoords({ lat: null, lon: null });
      if (feedInputRef.current) feedInputRef.current.value = "";
      await loadHistory();
      window.alert(`Feeding activity saved successfully. +${saved.karma_points ?? 10} Karma recorded.`);
    } catch (error) {
      window.alert((error as Error).message || "Unable to save feeding activity.");
    } finally {
      setFeedSubmitting(false);
    }
  };

  const handleRescueFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!validateFile(file, false)) {
      event.target.value = "";
      return;
    }
    if (rescueFile) URL.revokeObjectURL(rescueFile.url);
    setRescueFile({ file, url: URL.createObjectURL(file) });
  };

  const submitRescue = async () => {
    if (!rescueFile) return window.alert("Please upload a JPG or PNG photo of the animal.");
    if (!rescueLocation) return window.alert("Please enter the animal's location.");
    if (!rescueDescription.trim()) return window.alert("Please describe the rescue situation.");

    const formData = new FormData();
    formData.append("photo", rescueFile.file, rescueFile.file.name);
    formData.append("location", rescueLocation.trim());
    formData.append("description", rescueDescription.trim());
    formData.append("priority", priority);
    if (rescueCoords.lat !== null) formData.append("latitude", String(rescueCoords.lat));
    if (rescueCoords.lon !== null) formData.append("longitude", String(rescueCoords.lon));

    setRescueSubmitting(true);
    try {
      const saved = await apiRequest<{ status?: string; karma_points?: number }>(API.rescue, {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });

      setReportStatus(saved.status || "Pending");
      setReportStatusText(`Your ${priority} rescue report has been saved and is awaiting review.`);
      setRescueSuccess(true);
      URL.revokeObjectURL(rescueFile.url);
      setRescueFile(null);
      setRescueLocation("");
      setRescueDescription("");
      setRescueCoords({ lat: null, lon: null });
      if (rescueInputRef.current) rescueInputRef.current.value = "";
      await loadHistory();
      window.alert(`Rescue report saved successfully. +${saved.karma_points ?? 10} Karma recorded.`);
    } catch (error) {
      window.alert((error as Error).message || "Unable to save rescue report.");
    } finally {
      setRescueSubmitting(false);
    }
  };

  const handleAdoptFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!validateFile(file, false)) {
      event.target.value = "";
      return;
    }
    if (adoptFile) URL.revokeObjectURL(adoptFile.url);
    setAdoptFile({ file, url: URL.createObjectURL(file) });
  };

  const submitAdoption = async () => {
    if (!adoptFile) return window.alert("Please upload a JPG or PNG animal photo.");
    if (
      !adoptValues.name.trim() ||
      !adoptValues.type ||
      !adoptValues.age.trim() ||
      !adoptValues.gender ||
      !adoptLocation ||
      !adoptValues.details.trim() ||
      !adoptValues.contact.trim()
    ) {
      return window.alert("Please complete all animal listing fields.");
    }

    const formData = new FormData();
    formData.append("photo", adoptFile.file, adoptFile.file.name);
    formData.append("animal_name", adoptValues.name.trim());
    formData.append("animal_type", adoptValues.type);
    formData.append("age", adoptValues.age.trim());
    formData.append("gender", adoptValues.gender);
    formData.append("location", adoptLocation.trim());
    formData.append("details", adoptValues.details.trim());
    formData.append("contact", adoptValues.contact.trim());
    if (adoptCoords.lat !== null) formData.append("latitude", String(adoptCoords.lat));
    if (adoptCoords.lon !== null) formData.append("longitude", String(adoptCoords.lon));

    setAdoptSubmitting(true);
    try {
      const saved = await apiRequest<{ karma_points?: number }>(API.adopt, {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });

      setAdoptSuccess(true);
      URL.revokeObjectURL(adoptFile.url);
      setAdoptFile(null);
      setAdoptValues({ name: "", type: "", age: "", gender: "", details: "", contact: "" });
      setAdoptLocation("");
      setAdoptCoords({ lat: null, lon: null });
      if (adoptInputRef.current) adoptInputRef.current.value = "";
      await loadHistory();
      window.alert(`Animal listing saved successfully. +${saved.karma_points ?? 20} Karma recorded.`);
    } catch (error) {
      window.alert((error as Error).message || "Unable to save animal listing.");
    } finally {
      setAdoptSubmitting(false);
    }
  };

  async function loadAnimals() {
    setAnimalsLoading(true);
    setAnimalsError("");
    try {
      const data = await apiRequest<AdoptionAnimal[] | { items?: AdoptionAnimal[] }>(API.adopt, {
        method: "GET",
        headers: { ...authHeaders(), Accept: "application/json" },
      });
      setAnimals(Array.isArray(data) ? data : data.items || []);
    } catch (error) {
      setAnimalsError((error as Error).message || "Unable to load animals.");
    } finally {
      setAnimalsLoading(false);
    }
  }

  const switchAdoptTab = (tab: "list" | "find") => {
    setAdoptTab(tab);
    if (tab === "find") loadAnimals();
  };

  async function loadHistory() {
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const data = await apiRequest<
        HistoryRecord[] | { records?: HistoryRecord[]; total_karma_points?: number }
      >(API.history, {
        method: "GET",
        headers: { ...authHeaders(), Accept: "application/json" },
      });

      const records = Array.isArray(data) ? data : data.records || [];
      const total = Array.isArray(data)
        ? records.reduce((sum, record) => sum + Number(record.karma_points ?? record.karma ?? 0), 0)
        : Number(data.total_karma_points ?? 0);

      setHistory(records);
      setKarmaTotal(total);
    } catch (error) {
      setHistoryError((error as Error).message || "Could not load animal history.");
    } finally {
      setHistoryLoading(false);
    }
  }

  const historyCounts = history.reduce(
    (counts, record) => {
      const type = String(record.activity_type || record.activity || "").toLowerCase();
      if (type.includes("feed")) counts.feed += 1;
      else if (type.includes("rescue")) counts.rescue += 1;
      else if (type.includes("adopt")) counts.adopt += 1;
      return counts;
    },
    { feed: 0, rescue: 0, adopt: 0 },
  );

  const contactRescuer = (animal: AdoptionAnimal) => {
    const name = animal.animal_name || "this animal";
    setContactMessage(`Contact for ${name}: ${animal.contact || "Contact details unavailable"}`);
    setAdoptionRequestStatus("Contact Started");
    setAdoptionStatusText(`You have started a contact request for ${name}.`);
  };

  return (
    <KarmaLogLayout
      domainTitle="Jeeva"
      kicker="JEEVA KARMA"
      title={content.title}
      description={content.description}
      backHref="/dashboard/karma/jeeva"
      backLabel="Back to Jeeva Karma"
      sections={MENU.map((item) => ({ id: item.id, label: item.label, icon: item.icon }))}
      activeSection={section}
      onSectionChange={(id) => showSection(id as Section)}
      scoreValue={karmaTotal}
      scoreLevel="Karma Yogi"
    >
      {section === "animal" ? (
            <div className="seva-action-card">
              <form onSubmit={submitFeed}>
                <div className="kl-form-grid">
                <div className="kl-form-media">
                <div className="seva-step">
                  <div className="seva-step-number">1.</div>
                  <div>
                    <h3>Upload Proof</h3>
                    <p>Upload a clear photo or video showing that you fed a stray animal or bird.</p>
                  </div>
                </div>

                <label className="seva-upload-box" htmlFor="proofMedia">
                  <div className="seva-upload-icon"><Camera size={22} /></div>
                  <div className="seva-upload-title">Select Photo or Video</div>
                  <div className="seva-upload-text">JPG, JPEG, PNG or MP4 · Max 20 MB · Up to 5 files</div>
                </label>
                <input
                  ref={feedInputRef}
                  type="file"
                  id="proofMedia"
                  accept="image/jpeg,image/png,image/jpg,video/mp4"
                  multiple
                  hidden
                  onChange={handleFeedFiles}
                />

                <div className="seva-preview">
                  {feedFiles.map((item) => (
                    <div className="seva-preview-item" key={item.url}>
                      {item.file.type.startsWith("video/") ? (
                        <video src={item.url} controls />
                      ) : (
                        <img src={item.url} alt="Feeding proof preview" />
                      )}
                      <button
                        type="button"
                        className="seva-preview-remove"
                        onClick={() => removeFeedFile(item.url)}
                        aria-label="Remove uploaded file"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                </div>

                <div className="kl-form-fields">
                <div className="seva-form-group">
                  <label><MapPin size={14} /> Location</label>
                  <div className="seva-location-row">
                    <input
                      className="seva-input"
                      placeholder="Enter feeding location"
                      required
                      value={feedLocation}
                      onChange={(event) => setFeedLocation(event.target.value)}
                    />
                    <button
                      type="button"
                      className="seva-location-btn"
                      onClick={() =>
                        locate(setFeedLocation, setFeedStatus, (lat, lon) => setFeedCoords({ lat, lon }))
                      }
                    >
                      Use My Location
                    </button>
                  </div>
                  {feedStatus ? <div className="location-status">{feedStatus}</div> : null}
                </div>

                <div className="seva-form-group">
                  <label htmlFor="animalType"><Dog size={14} /> Animal Type</label>
                  <input
                    id="animalType"
                    className="seva-input"
                    placeholder="Example: Dog, Cat, Cow, Bird"
                    required
                    value={animalType}
                    onChange={(event) => setAnimalType(event.target.value)}
                  />
                </div>

                <div className="seva-form-group">
                  <label htmlFor="descriptionInput"><FileText size={14} /> Describe your seva</label>
                  <textarea
                    id="descriptionInput"
                    className="seva-textarea"
                    rows={4}
                    placeholder="Tell us about the animal you fed, what you provided, and how you helped…"
                    required
                    value={feedDescription}
                    onChange={(event) => setFeedDescription(event.target.value)}
                  />
                </div>

                <div className="ai-verification-box">
                  <div className="ai-verification-icon"><Bot size={20} /></div>
                  <div className="ai-verification-content">
                    <strong>AI Verification</strong>
                    <p>
                      {feedFiles.length
                        ? "Proof uploaded. Your submission will be reviewed after saving."
                        : "Upload proof to enable AI verification."}
                    </p>
                  </div>
                  <span className={`ai-status${feedFiles.length ? " checking" : ""}`}>{aiStatus}</span>
                </div>

                <div className="seva-karma-reward">
                  <div>
                    <span className="reward-icon"><Star size={18} /></span>
                    <span>Estimated Karma Reward</span>
                  </div>
                  <strong>+10 Karma</strong>
                </div>
                </div>
                </div>

                <div className="kl-form-footer">
                <button type="submit" className="seva-submit-btn" disabled={feedSubmitting}>
                  {feedSubmitting ? "Submitting…" : "Submit Seva for Verification"}
                </button>

                {feedSuccess ? (
                  <div className="seva-success-message show">
                    <span>
                    <Check size={14} strokeWidth={3} />
                  </span>
                    <div>
                      <strong>Seva submitted successfully!</strong>
                      <p>Your animal-feeding activity has been submitted for AI and community verification.</p>
                    </div>
                  </div>
                ) : null}
                </div>
              </form>
            </div>
          ) : null}

          {section === "rescue" ? (
            <div className="rescue-action-card">
              <div className="seva-step">
                <div className="seva-step-number">1.</div>
                <div>
                  <h3>Report an Animal in Need</h3>
                  <p>Help an injured, trapped, or abandoned animal by reporting the situation.</p>
                </div>
              </div>

              <div className="seva-form-group">
                <label><Camera size={14} /> Upload photo</label>
                <label className="seva-upload-box rescue-upload-box" htmlFor="rescuePhoto">
                  <div className="seva-upload-icon"><Camera size={22} /></div>
                  <div className="seva-upload-title">Upload Rescue Evidence</div>
                  <div className="seva-upload-text">JPG, JPEG or PNG · Max 10 MB</div>
                </label>
                <input
                  ref={rescueInputRef}
                  type="file"
                  id="rescuePhoto"
                  accept="image/jpeg,image/png,image/jpg"
                  hidden
                  onChange={handleRescueFile}
                />
                <div className="rescue-preview">
                  {rescueFile ? (
                    <div className="rescue-preview-item">
                      <img src={rescueFile.url} alt="Rescue evidence preview" />
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="seva-form-group">
                <label><MapPin size={14} /> GPS / Location</label>
                <div className="seva-location-row">
                  <input
                    className="seva-input"
                    placeholder="Enter animal location"
                    required
                    value={rescueLocation}
                    onChange={(event) => setRescueLocation(event.target.value)}
                  />
                  <button
                    type="button"
                    className="seva-location-btn"
                    onClick={() =>
                      locate(setRescueLocation, setRescueStatus, (lat, lon) =>
                        setRescueCoords({ lat, lon }),
                      )
                    }
                  >
                    Use My Location
                  </button>
                </div>
                {rescueStatus ? <div className="location-status">{rescueStatus}</div> : null}
              </div>

              <div className="seva-form-group">
                <label htmlFor="rescueDescription"><FileText size={14} /> Describe the situation</label>
                <textarea
                  id="rescueDescription"
                  className="seva-textarea"
                  rows={5}
                  placeholder="Describe what happened. Example: injured dog near road, trapped bird, abandoned puppy..."
                  required
                  value={rescueDescription}
                  onChange={(event) => setRescueDescription(event.target.value)}
                />
              </div>

              <div className="seva-form-group">
                <label><Siren size={14} /> Report priority</label>
                <div className="priority-options">
                  <label className="priority-option normal-priority">
                    <input
                      type="radio"
                      name="priority"
                      value="normal"
                      checked={priority === "normal"}
                      onChange={() => setPriority("normal")}
                    />
                    <span><span className="priority-dot priority-dot--ok" /> Normal</span>
                    <small>Regular rescue request</small>
                  </label>
                  <label className="priority-option emergency-priority">
                    <input
                      type="radio"
                      name="priority"
                      value="emergency"
                      checked={priority === "emergency"}
                      onChange={() => setPriority("emergency")}
                    />
                    <span><span className="priority-dot priority-dot--bad" /> Emergency</span>
                    <small>Immediate help required</small>
                  </label>
                </div>
              </div>

              <div className="report-status-box">
                <div className="report-status-icon"><ClipboardList size={20} /></div>
                <div className="report-status-content">
                  <strong>Track Report Status</strong>
                  <p>{reportStatusText}</p>
                </div>
                <span className="report-status">{reportStatus}</span>
              </div>

              <div className="rescue-karma-reward">
                <div>
                  <span className="reward-icon"><Star size={18} /></span>
                  <span>Karma after verification</span>
                </div>
                <strong>+10 Karma</strong>
              </div>

              <button type="button" className="seva-submit-btn" onClick={submitRescue} disabled={rescueSubmitting}>
                {rescueSubmitting ? "Submitting Report…" : "Submit Rescue Report"}
              </button>

              {rescueSuccess ? (
                <div className="seva-success-message show">
                  <span>
                    <Check size={14} strokeWidth={3} />
                  </span>
                  <div>
                    <strong>Rescue report submitted!</strong>
                    <p>Your report has been submitted. You can track its verification status here.</p>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {section === "adopt" ? (
            <div className="adopt-action-card">
              <div className="adopt-tabs">
                <button
                  type="button"
                  className={`adopt-tab${adoptTab === "list" ? " active" : ""}`}
                  onClick={() => switchAdoptTab("list")}
                >
                  List an Animal
                </button>
                <button
                  type="button"
                  className={`adopt-tab${adoptTab === "find" ? " active" : ""}`}
                  onClick={() => switchAdoptTab("find")}
                >
                  Find Animals
                </button>
              </div>

              {adoptTab === "list" ? (
                <div>
                  <div className="seva-step">
                    <div className="seva-step-number">1.</div>
                    <div>
                      <h3>List an Animal for Adoption</h3>
                      <p>Help a stray find a safe and loving home.</p>
                    </div>
                  </div>

                  <div className="seva-form-group">
                    <label><Camera size={14} /> Animal photo</label>
                    <label className="seva-upload-box" htmlFor="adoptAnimalPhoto">
                      <div className="seva-upload-icon"><PawPrint size={22} /></div>
                      <div className="seva-upload-title">Upload Animal Photo</div>
                      <div className="seva-upload-text">JPG, JPEG or PNG · Max 10 MB</div>
                    </label>
                    <input
                      ref={adoptInputRef}
                      type="file"
                      id="adoptAnimalPhoto"
                      accept="image/jpeg,image/png,image/jpg"
                      hidden
                      onChange={handleAdoptFile}
                    />
                    <div className="seva-preview">
                      {adoptFile ? (
                        <div className="seva-preview-item">
                          <img src={adoptFile.url} alt="Adoption animal preview" />
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="adopt-form-grid">
                    <div className="seva-form-group">
                      <label htmlFor="adoptAnimalName"><PawPrint size={14} /> Animal name</label>
                      <input
                        id="adoptAnimalName"
                        className="seva-input"
                        placeholder="Example: Bruno"
                        value={adoptValues.name}
                        onChange={(event) =>
                          setAdoptValues((values) => ({ ...values, name: event.target.value }))
                        }
                      />
                    </div>
                    <div className="seva-form-group">
                      <label htmlFor="adoptAnimalType">Animal Type</label>
                      <select
                        id="adoptAnimalType"
                        className="seva-input"
                        value={adoptValues.type}
                        onChange={(event) =>
                          setAdoptValues((values) => ({ ...values, type: event.target.value }))
                        }
                      >
                        <option value="">Select animal</option>
                        {["Dog", "Cat", "Cow", "Bird", "Other"].map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="adopt-form-grid">
                    <div className="seva-form-group">
                      <label htmlFor="adoptAnimalAge">Age</label>
                      <input
                        id="adoptAnimalAge"
                        className="seva-input"
                        placeholder="Example: 2 years"
                        value={adoptValues.age}
                        onChange={(event) =>
                          setAdoptValues((values) => ({ ...values, age: event.target.value }))
                        }
                      />
                    </div>
                    <div className="seva-form-group">
                      <label htmlFor="adoptAnimalGender">Gender</label>
                      <select
                        id="adoptAnimalGender"
                        className="seva-input"
                        value={adoptValues.gender}
                        onChange={(event) =>
                          setAdoptValues((values) => ({ ...values, gender: event.target.value }))
                        }
                      >
                        <option value="">Select gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                    </div>
                  </div>

                  <div className="seva-form-group">
                    <label><MapPin size={14} /> Location</label>
                    <div className="seva-location-row">
                      <input
                        className="seva-input"
                        placeholder="Enter animal location"
                        value={adoptLocation}
                        onChange={(event) => setAdoptLocation(event.target.value)}
                      />
                      <button
                        type="button"
                        className="seva-location-btn"
                        onClick={() =>
                          locate(setAdoptLocation, setAdoptStatus, (lat, lon) => setAdoptCoords({ lat, lon }))
                        }
                      >
                        Use My Location
                      </button>
                    </div>
                    {adoptStatus ? <div className="location-status">{adoptStatus}</div> : null}
                  </div>

                  <div className="seva-form-group">
                    <label htmlFor="adoptAnimalDetails"><FileText size={14} /> Animal details</label>
                    <textarea
                      id="adoptAnimalDetails"
                      className="seva-textarea"
                      rows={4}
                      placeholder="Describe the animal, personality, health condition and care requirements…"
                      value={adoptValues.details}
                      onChange={(event) =>
                        setAdoptValues((values) => ({ ...values, details: event.target.value }))
                      }
                    />
                  </div>

                  <div className="seva-form-group">
                    <label htmlFor="adopterContact"><Phone size={14} /> Contact information</label>
                    <input
                      id="adopterContact"
                      className="seva-input"
                      placeholder="Phone or email for interested adopters"
                      value={adoptValues.contact}
                      onChange={(event) =>
                        setAdoptValues((values) => ({ ...values, contact: event.target.value }))
                      }
                    />
                  </div>

                  <div className="seva-karma-reward">
                    <div>
                      <span className="reward-icon"><Star size={18} /></span>
                      <span>Karma for verified adoption/help</span>
                    </div>
                    <strong>+20 Karma</strong>
                  </div>

                  <button
                    type="button"
                    className="seva-submit-btn"
                    onClick={submitAdoption}
                    disabled={adoptSubmitting}
                  >
                    {adoptSubmitting ? "Submitting…" : "List Animal for Adoption"}
                  </button>

                  {adoptSuccess ? (
                    <div className="seva-success-message show">
                      <span>
                    <Check size={14} strokeWidth={3} />
                  </span>
                      <div>
                        <strong>Animal listed successfully!</strong>
                        <p>
                          Your adoption listing has been submitted for verification. +20 Karma will be
                          awarded after verification.
                        </p>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div>
                  <div className="seva-step">
                    <div className="seva-step-number">2.</div>
                    <div>
                      <h3>Find Animals Available for Adoption</h3>
                      <p>Find animals listed by rescuers and people helping strays.</p>
                    </div>
                  </div>

                  <div className="adoption-cards">
                    {animalsLoading ? <p>Loading available animals…</p> : null}
                    {animalsError ? <p>{animalsError}</p> : null}
                    {!animalsLoading && !animalsError && animals.length === 0 ? (
                      <p>No animals are currently listed for adoption.</p>
                    ) : null}

                    {animals.map((animal, index) => (
                      <div className="adoption-card" key={animal.id ?? index}>
                        <div className="adoption-card-image">
                          {animal.photo_path ? (
                            <img src={mediaUrl(animal.photo_path)} alt={animal.animal_name || "Animal"} />
                          ) : (
                            <PawPrint size={28} />
                          )}
                        </div>
                        <div className="adoption-card-content">
                          <h3>{animal.animal_name || "Animal"}</h3>
                          <p>{animal.details || animal.description || "Looking for a safe and loving home."}</p>
                          <span>{animal.animal_type || "Animal"}</span>
                          <span><MapPin size={13} /> {animal.location || "Location not provided"}</span>
                          <button
                            type="button"
                            className="contact-adopter-btn"
                            onClick={() => contactRescuer(animal)}
                          >
                            Contact Rescuer
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {contactMessage ? (
                    <div className="adoption-contact-message" style={{ display: "block" }}>
                      {contactMessage}
                    </div>
                  ) : null}

                  <div className="adoption-status-box">
                    <div className="report-status-icon"><House size={20} /></div>
                    <div>
                      <strong>Track Adoption Status</strong>
                      <p>{adoptionStatusText}</p>
                    </div>
                    <span className="report-status">{adoptionRequestStatus}</span>
                  </div>

                  <div className="seva-karma-reward">
                    <div>
                      <span className="reward-icon"><Star size={18} /></span>
                      <span>Karma for verified adoption/help</span>
                    </div>
                    <strong>+20 Karma</strong>
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {section === "history" ? (
            <div className="animal-history-section">
              <div className="history-summary">
                <div className="history-summary-card">
                  <span className="summary-icon"><KarmaIcon icon="dog" size={18} /></span>
                  <div>
                    <strong>{historyCounts.feed}</strong>
                    <span>Feed Activities</span>
                  </div>
                </div>
                <div className="history-summary-card">
                  <span className="summary-icon"><KarmaIcon icon="ambulance" size={18} /></span>
                  <div>
                    <strong>{historyCounts.rescue}</strong>
                    <span>Rescue Reports</span>
                  </div>
                </div>
                <div className="history-summary-card">
                  <span className="summary-icon"><KarmaIcon icon="house" size={18} /></span>
                  <div>
                    <strong>{historyCounts.adopt}</strong>
                    <span>Adoption Activities</span>
                  </div>
                </div>
              </div>

              <div className="animal-history-table-wrapper">
                <table className="animal-history-table">
                  <thead>
                    <tr>
                      <th>ACTIVITY</th>
                      <th>DATE</th>
                      <th>DETAILS</th>
                      <th>STATUS</th>
                      <th>KARMA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((record, index) => {
                      const type = String(record.activity_type || record.activity || "").toLowerCase();
                      const icon = type.includes("rescue") ? "ambulance" : type.includes("adopt") ? "house" : "dog";
                      const date = record.date || record.created_at;
                      const points = Number(record.karma_points ?? record.karma ?? 0);
                      return (
                        <tr key={index}>
                          <td>
                            <div className="history-activity">
                              <span className="history-activity-icon"><KarmaIcon icon={icon} size={18} /></span>
                              <span>{record.title || record.activity_type || "Animal Activity"}</span>
                            </div>
                          </td>
                          <td>
                            <span className="history-date">
                              {date
                                ? new Date(date).toLocaleDateString("en-IN", {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                  })
                                : "—"}
                            </span>
                          </td>
                          <td>
                            <span className="history-details">
                              {record.details || record.description || record.location || "—"}
                            </span>
                          </td>
                          <td>
                            <span className="history-status-badge">{record.status || "Pending"}</span>
                          </td>
                          <td>
                            <span className="history-karma">+{points} pts</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {!history.length ? (
                  <div className="history-empty">
                    <div><PawPrint size={22} /></div>
                    <h3>{historyLoading ? "Loading your history…" : "No Animal History Yet"}</h3>
                    <p>
                      {historyError ||
                        "Complete a Jeeva Karma activity and your record will appear here."}
                    </p>
                  </div>
                ) : null}

                <div className="history-total-row">
                  <span>Total Karma Points</span>
                  <strong>{karmaTotal.toLocaleString("en-IN")}</strong>
                </div>
              </div>
            </div>
          ) : null}
    </KarmaLogLayout>
  );
}
