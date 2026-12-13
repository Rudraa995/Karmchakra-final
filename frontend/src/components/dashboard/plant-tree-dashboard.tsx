"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { API_BASE_URL, apiRequest, clearSession, getToken, mediaUrl } from "@/lib/api";
import KarmaLogLayout from "./KarmaLogLayout";
import KarmaIcon from "@/components/karma-icon";
import { useCompetitions, useRewardTiers } from "@/lib/catalog-data";
import {
  Camera,
  Check,
  Gift,
  Lock,
  MapPin,
  School,
  ShieldCheck,
  Siren,
  Sprout,
  Trophy,
} from "lucide-react";

type Section = "plant-tree" | "tree-history" | "emergency" | "rewards" | "competitions";

type TreeRecord = {
  id?: number;
  tree_name?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  description?: string;
  status?: string;
  created_at?: string;
  photo_path?: string;
};

type IncidentRecord = {
  id?: number;
  incident_type?: string;
  location?: string;
  description?: string;
  status?: string;
  created_at?: string;
};

type FileItem = { file: File; url: string };

const TREE_API = `${API_BASE_URL}/api/trees/`;
const EMERGENCY_API = `${API_BASE_URL}/api/emergencies/`;
const KARMA_PER_TREE = 10;

const SECTION_INFO: Record<Section, [string, string]> = {
  "plant-tree": ["Plant a Tree", "Upload a photo and let our AI verify your contribution."],
  "tree-history": ["Tree History", "View your planted trees and earned Karma points."],
  emergency: ["Emergency Reporting", "Report environmental incidents and help protect nature."],
  rewards: ["Rewards", "Your environmental actions unlock exciting rewards."],
  competitions: [
    "School & College Competitions",
    "Represent your campus and climb the environmental rankings.",
  ],
};

const MENU: { id: Section; icon: string; label: string }[] = [
  { id: "plant-tree", icon: "sprout", label: "Plant Tree" },
  { id: "tree-history", icon: "tree", label: "Tree History" },
  { id: "emergency", icon: "siren", label: "Emergency" },
  { id: "rewards", icon: "gift", label: "Rewards" },
  { id: "competitions", icon: "graduation-cap", label: "Competitions" },
];

const INCIDENT_TYPES = [
  { icon: "tree", type: "Illegal Cutting" },
  { icon: "flame", type: "Forest Fire" },
  { icon: "warning", type: "Pollution" },
  { icon: "droplet", type: "Water Leakage" },
];

const REWARDS = [
  { icon: "sprout", title: "10 Trees Planted", text: "10% discount on selected eco-friendly products." },
  { icon: "tree", title: "20 Trees Planted", text: "Unlock a 15% eco-store discount." },
  { icon: "trophy", title: "30 Trees Planted", text: "Unlock your exclusive Karma badge." },
  { icon: "trophy", title: "40 Trees Planted", text: "Unlock a silver Karma badge." },
  { icon: "trophy", title: "50 Trees Planted", text: "Unlock a gold Karma badge." },
  { icon: "crown", title: "100 Trees Planted", text: "Unlock the Eco Champion title." },
];

const COLLEGES = [
  ["#1", "SCET", "4,230"],
  ["#2", "SVNIT", "3,910"],
  ["#3", "PDEU", "3,540"],
  ["#4", "NIT Surat", "3,220"],
];

const SCHOOLS = [
  ["#1", "DPS Surat", "1,840"],
  ["#2", "St. Xavier's", "1,620"],
  ["#3", "Ryan Intl.", "1,490"],
];

const COMPETITIONS = [
  { icon: "sprout", title: "Green Campus Challenge", college: "SCET", date: "20 Oct 2026", reward: "₹10,000 Eco Grant" },
  { icon: "tree", title: "Tree Plantation Drive", college: "SVNIT", date: "25 Oct 2026", reward: "Eco Champion Badge" },
  { icon: "recycle", title: "Clean Campus Mission", college: "PDEU", date: "30 Oct 2026", reward: "₹7,500 Sustainability Grant" },
  { icon: "droplet", title: "Water Conservation Challenge", college: "NIT Surat", date: "5 Nov 2026", reward: "Eco Store Vouchers" },
];

function validatePhoto(file: File | undefined): boolean {
  if (!file) {
    window.alert("Please upload a photo.");
    return false;
  }
  if (!["image/jpeg", "image/png", "image/jpg"].includes(file.type)) {
    window.alert("Only JPG, JPEG and PNG images are allowed.");
    return false;
  }
  if (file.size > 10 * 1024 * 1024) {
    window.alert("Photo size cannot exceed 10 MB.");
    return false;
  }
  return true;
}

export default function PlantTreeDashboard() {
  const [section, setSection] = useState<Section>("plant-tree");
  const rewardTiers = useRewardTiers(
    REWARDS.map((reward) => ({
      trees_required: 0,
      title: reward.title,
      description: reward.text,
      icon: reward.icon,
    })),
  );
  const competitions = useCompetitions(COMPETITIONS);

  // Tree form
  const [treePhoto, setTreePhoto] = useState<FileItem | null>(null);
  const [treeName, setTreeName] = useState("");
  const [treeLocation, setTreeLocation] = useState("");
  const [treeCoords, setTreeCoords] = useState<{ lat: number | null; lon: number | null }>({
    lat: null,
    lon: null,
  });
  const [treeLocationStatus, setTreeLocationStatus] = useState("");
  const [treeDescription, setTreeDescription] = useState("");
  const [treeSubmitting, setTreeSubmitting] = useState(false);
  const [treeResult, setTreeResult] = useState<TreeRecord | null>(null);
  const [showTreeSuccess, setShowTreeSuccess] = useState(false);

  // Trees history
  const [trees, setTrees] = useState<TreeRecord[]>([]);
  const [treesLoading, setTreesLoading] = useState(false);
  const [treesError, setTreesError] = useState("");

  // Emergency
  const [incidentType, setIncidentType] = useState("");
  const [incidentPhoto, setIncidentPhoto] = useState<FileItem | null>(null);
  const [incidentLocation, setIncidentLocation] = useState("");
  const [incidentCoords, setIncidentCoords] = useState<{ lat: number | null; lon: number | null }>({
    lat: null,
    lon: null,
  });
  const [incidentLocationStatus, setIncidentLocationStatus] = useState("");
  const [incidentDescription, setIncidentDescription] = useState("");
  const [incidentSubmitting, setIncidentSubmitting] = useState(false);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [incidentsError, setIncidentsError] = useState("");
  const [showIncidentSuccess, setShowIncidentSuccess] = useState(false);

  const treeInputRef = useRef<HTMLInputElement>(null);
  const incidentInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (treePhoto) URL.revokeObjectURL(treePhoto.url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treePhoto]);

  useEffect(() => {
    return () => {
      if (incidentPhoto) URL.revokeObjectURL(incidentPhoto.url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incidentPhoto]);

  useEffect(() => {
    loadTrees();
    loadIncidents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showSection = (next: Section) => {
    setSection(next);
    if (next === "tree-history") loadTrees();
    if (next === "emergency") loadIncidents();
  };

  const requireLogin = () => {
    if (getToken()) return true;
    window.alert("Please log in to submit a tree.");
    window.setTimeout(() => {
      window.location.href = "/login";
    }, 1500);
    return false;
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
        setText(`${lat.toFixed(6)}, ${lon.toFixed(6)}`);
        setStatus("Location detected successfully.");
        onSuccess(lat, lon);
      },
      () => setStatus("Unable to get location. Please allow location access."),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };

  const handleTreePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!validatePhoto(file)) {
      event.target.value = "";
      return;
    }
    if (treePhoto) URL.revokeObjectURL(treePhoto.url);
    setTreePhoto({ file, url: URL.createObjectURL(file) });
  };

  const resetTreeForm = () => {
    setTreeName("");
    setTreeDescription("");
    setTreeLocation("");
    setTreeLocationStatus("");
    setTreeCoords({ lat: null, lon: null });
    if (treePhoto) URL.revokeObjectURL(treePhoto.url);
    setTreePhoto(null);
    if (treeInputRef.current) treeInputRef.current.value = "";
  };

  const submitTree = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!requireLogin()) return;

    const photo = treePhoto?.file;
    if (!validatePhoto(photo)) return;
    if (!treeName.trim()) return window.alert("Please enter the tree name.");
    if (!treeLocation || treeCoords.lat === null || treeCoords.lon === null) {
      return window.alert("Please get your GPS location before submitting.");
    }
    if (treeDescription.trim().length < 10) {
      return window.alert("Description must contain 10 to 500 characters.");
    }

    const formData = new FormData();
    formData.append("tree_photo", photo as File, (photo as File).name);
    formData.append("tree_name", treeName.trim());
    formData.append("location", treeLocation.trim());
    formData.append("latitude", String(treeCoords.lat));
    formData.append("longitude", String(treeCoords.lon));
    formData.append("description", treeDescription.trim());

    setTreeSubmitting(true);
    try {
      const data = await apiRequest<TreeRecord>(TREE_API, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData,
      });

      setTreeResult(data);
      setShowTreeSuccess(true);
      resetTreeForm();
      await loadTrees();
    } catch (error) {
      const message = (error as Error).message;
      if (/401/.test(message) || /not authenticated|token|credential/i.test(message)) {
        clearSession();
        window.alert("Your session has expired. Please log in again.");
        window.setTimeout(() => {
          window.location.href = "/login";
        }, 1500);
      } else {
        window.alert(message || "Tree submission failed.");
      }
    } finally {
      setTreeSubmitting(false);
    }
  };

  async function loadTrees() {
    setTreesLoading(true);
    setTreesError("");
    try {
      const data = await apiRequest<TreeRecord[]>(TREE_API, {
        method: "GET",
        headers: { ...authHeaders(), Accept: "application/json" },
      });
      setTrees(Array.isArray(data) ? data : []);
    } catch (error) {
      setTreesError((error as Error).message || "Unable to load tree history.");
    } finally {
      setTreesLoading(false);
    }
  }

  const handleIncidentPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!validatePhoto(file)) {
      event.target.value = "";
      return;
    }
    if (incidentPhoto) URL.revokeObjectURL(incidentPhoto.url);
    setIncidentPhoto({ file, url: URL.createObjectURL(file) });
  };

  const resetIncidentForm = () => {
    setIncidentType("");
    setIncidentLocation("");
    setIncidentLocationStatus("");
    setIncidentCoords({ lat: null, lon: null });
    setIncidentDescription("");
    if (incidentPhoto) URL.revokeObjectURL(incidentPhoto.url);
    setIncidentPhoto(null);
    if (incidentInputRef.current) incidentInputRef.current.value = "";
  };

  const submitIncident = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validatePhoto(incidentPhoto?.file)) return;
    if (!incidentType) return window.alert("Please select an incident type.");
    if (!incidentLocation || incidentCoords.lat === null || incidentCoords.lon === null) {
      return window.alert("Please get the incident location before submitting.");
    }
    if (incidentDescription.trim().length < 10) {
      return window.alert("Description must contain 10 to 500 characters.");
    }

    const formData = new FormData();
    formData.append("incident_type", incidentType);
    formData.append("incident_photo", incidentPhoto?.file as File, (incidentPhoto?.file as File).name);
    formData.append("location", incidentLocation.trim());
    formData.append("latitude", String(incidentCoords.lat));
    formData.append("longitude", String(incidentCoords.lon));
    formData.append("description", incidentDescription.trim());

    setIncidentSubmitting(true);
    try {
      await apiRequest(EMERGENCY_API, { method: "POST", headers: authHeaders(), body: formData });
      setShowIncidentSuccess(true);
      resetIncidentForm();
      await loadIncidents();
    } catch (error) {
      window.alert((error as Error).message || "Emergency report submission failed.");
    } finally {
      setIncidentSubmitting(false);
    }
  };

  async function loadIncidents() {
    setIncidentsError("");
    try {
      const data = await apiRequest<IncidentRecord[]>(EMERGENCY_API, {
        method: "GET",
        headers: { ...authHeaders(), Accept: "application/json" },
      });
      setIncidents(Array.isArray(data) ? data : []);
    } catch (error) {
      setIncidentsError((error as Error).message || "Unable to load emergency history.");
    }
  }

  const points = trees.length * KARMA_PER_TREE;
  const [pageTitle, pageDescription] = SECTION_INFO[section];

  const authHeaders = (): Record<string, string> => {
    const token = getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  return (
    <>
      <KarmaLogLayout
        domainTitle="Prakriti"
        kicker="PRAKRITI KARMA"
        title={pageTitle}
        description={pageDescription}
        backHref="/dashboard/karma/prakriti"
        backLabel="Back to Prakriti Karma"
        sections={MENU.map((item) => ({ id: item.id, label: item.label, icon: item.icon }))}
        activeSection={section}
        onSectionChange={(id) => showSection(id as Section)}
        scoreValue={points}
        scoreLevel="Karma Yogi"
      >
        {section === "plant-tree" ? (
          <section className="dashboard-section active">
            <div className="plant-tree-card">
              <form onSubmit={submitTree}>
                <div className="kl-form-grid">
                <div className="kl-form-media form-section">
                  <label className="form-label" htmlFor="treePhoto">
                    <span>1.</span> Upload Tree Photo
                  </label>
                  <p className="form-help">Upload a clear photo showing the tree you planted.</p>
                  <label htmlFor="treePhoto" className="upload-box">
                    <div className="upload-icon"><Camera size={22} /></div>
                    <div className="upload-title">{treePhoto ? "Change Photo" : "Select Photo"}</div>
                    <div className="upload-subtitle">JPG, JPEG or PNG · Max 10 MB</div>
                    <input
                      ref={treeInputRef}
                      type="file"
                      id="treePhoto"
                      accept="image/jpeg,image/png,image/jpg"
                      hidden
                      onChange={handleTreePhoto}
                    />
                  </label>

                  {treePhoto ? (
                    <div className="photo-preview-container active" style={{ display: "inline-block" }}>
                      <img src={treePhoto.url} alt="Tree preview" />
                      <button
                        type="button"
                        className="remove-photo"
                        aria-label="Remove tree photo"
                        onClick={() => {
                          if (treePhoto) URL.revokeObjectURL(treePhoto.url);
                          setTreePhoto(null);
                          if (treeInputRef.current) treeInputRef.current.value = "";
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ) : null}
                </div>

                <div className="kl-form-fields">
                <div className="form-section">
                  <label htmlFor="treeName" className="form-label">
                    <span>2.</span> Tree Name
                  </label>
                  <p className="form-help">What type of tree did you plant?</p>
                  <input
                    id="treeName"
                    className="tree-input"
                    placeholder="e.g. Neem, Banyan, Mango"
                    maxLength={100}
                    required
                    value={treeName}
                    onChange={(event) => setTreeName(event.target.value)}
                  />
                </div>

                <div className="form-section">
                  <label htmlFor="location" className="form-label">
                    <span>3.</span> GPS Location
                  </label>
                  <p className="form-help">Tell us where the tree was planted.</p>
                  <div className="location-row">
                    <input
                      id="location"
                      className="tree-input"
                      placeholder="Your planting location"
                      readOnly
                      required
                      value={treeLocation}
                    />
                    <button
                      type="button"
                      className="location-btn"
                      onClick={() =>
                        locate(setTreeLocation, setTreeLocationStatus, (lat, lon) =>
                          setTreeCoords({ lat, lon }),
                        )
                      }
                    >
                      <MapPin size={14} /> Get Location
                    </button>
                  </div>
                  <div className="location-status">{treeLocationStatus}</div>
                </div>

                <div className="form-section">
                  <label htmlFor="description" className="form-label">
                    <span>4.</span> Describe Your Contribution
                  </label>
                  <p className="form-help">Tell us a little about your tree planting activity.</p>
                  <textarea
                    id="description"
                    className="tree-input tree-textarea"
                    maxLength={500}
                    rows={5}
                    placeholder="Describe your tree planting activity…"
                    required
                    value={treeDescription}
                    onChange={(event) => setTreeDescription(event.target.value)}
                  />
                  <div className="character-count">
                    <span>{treeDescription.length}</span> / 500
                  </div>
                </div>

                <div className="verification-info">
                  <div className="verification-icon"><ShieldCheck size={20} /></div>
                  <div>
                    <h3>AI Verification</h3>
                    <p>Our Karma AI will analyze your photo, location and details to verify your Karma.</p>
                  </div>
                </div>
                </div>
                </div>

                <div className="kl-form-footer">
                <button type="submit" className="submit-btn" disabled={treeSubmitting}>
                  {treeSubmitting ? "Submitting…" : "Submit for Verification"}
                </button>
                <p className="secure-note"><Lock size={12} /> Your submission is securely processed for Karma verification.</p>
                </div>
              </form>
            </div>

            {treeResult ? (
              <div className="submission-result" style={{ display: "block" }}>
                <div className="result-header">
                  <div>
                    <span className="heading-kicker">
                      {treeResult.status?.toLowerCase().includes("verif") || treeResult.status?.toLowerCase() === "approved"
                        ? "SUBMISSION SUCCESSFUL"
                        : "SUBMITTED FOR REVIEW"}
                    </span>
                    <h2>Your Tree Contribution</h2>
                  </div>
                  <span className="status-badge">{treeResult.status || "Pending"}</span>
                </div>
                <div className="result-content">
                  <div className="result-photo">
                    {treeResult.photo_path ? (
                      <img src={mediaUrl(treeResult.photo_path)} alt="Submitted tree" />
                    ) : null}
                  </div>
                  <div className="result-details">
                    <div className="detail-item">
                      <span className="detail-label">Tree Name</span>
                      <span className="detail-value">{treeResult.tree_name}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Location</span>
                      <span className="detail-value">{treeResult.location}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Latitude</span>
                      <span className="detail-value">{treeResult.latitude}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Longitude</span>
                      <span className="detail-value">{treeResult.longitude}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Description</span>
                      <span className="detail-value">{treeResult.description}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Submitted At</span>
                      <span className="detail-value">
                        {treeResult.created_at ? new Date(treeResult.created_at).toLocaleString("en-IN") : "—"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </section>
        ) : null}

        {section === "tree-history" ? (
          <section className="dashboard-section active">
            <div className="history-card">
              <div className="history-head">
                <span>Tree</span>
                <span>Date</span>
                <span>Location</span>
                <span>Status</span>
                <span>Karma</span>
              </div>
              <div>
                {trees.map((tree) => {
                  const status = String(tree.status || "pending").toLowerCase();
                  return (
                    <div className="history-row" key={tree.id}>
                      <span>
                        <div className="tree-name"><Sprout size={14} /> {tree.tree_name || "Unnamed tree"}</div>
                      </span>
                      <span>
                        {tree.created_at ? new Date(tree.created_at).toLocaleDateString("en-IN") : "—"}
                      </span>
                      <span><MapPin size={13} /> {tree.location || "—"}</span>
                      <span>
                        <span className={`status ${status}`}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </span>
                      </span>
                      <span>
                        <span className="karma-points">{KARMA_PER_TREE} pts</span>
                      </span>
                    </div>
                  );
                })}
              </div>
              {!trees.length ? (
                <div className="history-empty">
                  <Sprout size={14} /> {treesLoading ? "Loading tree history…" : treesError || "No trees planted yet."}
                  <br />
                  {!treesLoading && !treesError ? "Plant a tree to create your first history record." : null}
                </div>
              ) : null}
              <div className="history-total">
                <span>Total Karma Points</span>
                <strong>{points} pts</strong>
              </div>
            </div>
          </section>
        ) : null}

        {section === "emergency" ? (
          <section className="dashboard-section active">
            <div className="emergency-grid">
              {INCIDENT_TYPES.map((incident) => (
                <button
                  type="button"
                  key={incident.type}
                  className={`emergency-card${incidentType === incident.type ? " selected" : ""}`}
                  onClick={() => setIncidentType(incident.type)}
                >
                  <span><KarmaIcon icon={incident.icon} size={16} /></span>
                  <h3>{incident.type}</h3>
                </button>
              ))}
            </div>

            <div className="emergency-report-card">
              <div className="emergency-report-header">
                <div className="emergency-report-icon"><Siren size={20} /></div>
                <div>
                  <h2>Report an Environmental Incident</h2>
                  <p>Provide evidence and details to help us respond.</p>
                </div>
              </div>

              <form onSubmit={submitIncident}>
                <div className="emergency-form-section">
                  <label className="emergency-form-label" htmlFor="incidentType">
                    <span>1.</span> Incident Type
                  </label>
                  <select
                    id="incidentType"
                    className="emergency-input"
                    required
                    value={incidentType}
                    onChange={(event) => setIncidentType(event.target.value)}
                  >
                    <option value="">Select incident type</option>
                    {INCIDENT_TYPES.map((incident) => (
                      <option key={incident.type} value={incident.type}>
                        {incident.type}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="emergency-form-section">
                  <label className="emergency-form-label" htmlFor="incidentPhoto">
                    <span>2.</span> Upload Photo Evidence
                  </label>
                  <p className="emergency-form-help">Upload a clear photo showing the incident.</p>
                  <label htmlFor="incidentPhoto" className="emergency-upload-box">
                    <div className="emergency-upload-icon"><Camera size={22} /></div>
                    <div className="emergency-upload-title">
                      {incidentPhoto ? "Change Evidence Photo" : "Select Evidence Photo"}
                    </div>
                    <div className="emergency-upload-subtitle">JPG, JPEG or PNG · Max 10 MB</div>
                    <input
                      ref={incidentInputRef}
                      type="file"
                      id="incidentPhoto"
                      accept="image/jpeg,image/png,image/jpg"
                      hidden
                      onChange={handleIncidentPhoto}
                    />
                  </label>
                  {incidentPhoto ? (
                    <div className="incident-preview-container active" style={{ display: "inline-block" }}>
                      <img src={incidentPhoto.url} alt="Incident preview" />
                    </div>
                  ) : null}
                </div>

                <div className="emergency-form-section">
                  <label className="emergency-form-label" htmlFor="incidentLocation">
                    <span>3.</span> Location
                  </label>
                  <div className="emergency-location-row">
                    <input
                      id="incidentLocation"
                      className="emergency-input"
                      placeholder="Incident location"
                      readOnly
                      required
                      value={incidentLocation}
                    />
                    <button
                      type="button"
                      className="emergency-location-btn"
                      onClick={() =>
                        locate(setIncidentLocation, setIncidentLocationStatus, (lat, lon) =>
                          setIncidentCoords({ lat, lon }),
                        )
                      }
                    >
                      <MapPin size={14} /> Get Location
                    </button>
                  </div>
                  <div className="emergency-location-status">{incidentLocationStatus}</div>
                </div>

                <div className="emergency-form-section">
                  <label htmlFor="incidentDescription" className="emergency-form-label">
                    <span>4.</span> Describe the Incident
                  </label>
                  <textarea
                    id="incidentDescription"
                    className="emergency-input emergency-textarea"
                    maxLength={1000}
                    rows={6}
                    placeholder="Describe the environmental incident…"
                    required
                    value={incidentDescription}
                    onChange={(event) => setIncidentDescription(event.target.value)}
                  />
                  <div className="emergency-character-count">
                    <span>{incidentDescription.length}</span> / 1000
                  </div>
                </div>

                <button type="submit" className="emergency-submit-btn" disabled={incidentSubmitting}>
                  {incidentSubmitting ? "Submitting…" : "Submit Report"}
                </button>
                <p className="emergency-secure-note"><Lock size={12} /> Your report is securely processed.</p>
              </form>
            </div>

            <div className="history-card" style={{ marginTop: 32 }}>
              <div className="history-head emergency-history-row">
                <span>Incident</span>
                <span>Date</span>
                <span>Location</span>
                <span>Status</span>
                <span>Description</span>
              </div>
              {incidents.map((incident) => {
                const status = String(incident.status || "pending").toLowerCase();
                return (
                  <div className="history-row emergency-history-row" key={incident.id}>
                    <span><Siren size={14} /> {incident.incident_type || "Unknown incident"}</span>
                    <span>
                      {incident.created_at ? new Date(incident.created_at).toLocaleDateString("en-IN") : "—"}
                    </span>
                    <span><MapPin size={13} /> {incident.location || "—"}</span>
                    <span>
                      <span className={`status ${status}`}>{status}</span>
                    </span>
                    <span>{incident.description || "—"}</span>
                  </div>
                );
              })}
              {!incidents.length ? (
                <div className="history-empty"><Siren size={16} /> {incidentsError || "No emergency reports submitted yet."}</div>
              ) : null}
            </div>
          </section>
        ) : null}

        {section === "rewards" ? (
          <section className="dashboard-section active">
            <div className="section-title">
              <span className="section-icon"><Gift size={18} /></span>
              <div>
                <h2>Rewards</h2>
                <p>Your environmental actions unlock exciting rewards.</p>
              </div>
            </div>
            <div className="rewards-preview">
              {rewardTiers.map((reward) => (
                <div className="reward-preview-card" key={reward.title}>
                  <span className="reward-icon"><KarmaIcon icon={reward.icon} size={18} /></span>
                  <h3>{reward.title}</h3>
                  <p>{reward.description}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {section === "competitions" ? (
          <section className="dashboard-section active">
            <div className="competition-grid">
              <div className="competition-card">
                <h3><School size={16} /> Top Colleges</h3>
                {COLLEGES.map(([rank, name, value]) => (
                  <div className="ranking-row" key={name}>
                    <span>{rank}</span>
                    <strong>{name}</strong>
                    <b>{value}</b>
                  </div>
                ))}
              </div>
              <div className="competition-card">
                <h3><School size={16} /> Top Schools</h3>
                {SCHOOLS.map(([rank, name, value]) => (
                  <div className="ranking-row" key={name}>
                    <span>{rank}</span>
                    <strong>{name}</strong>
                    <b>{value}</b>
                  </div>
                ))}
              </div>
            </div>

            <div className="competition-details">
              <div className="competition-details-header">
                <h2><Trophy size={18} /> Competition Details</h2>
                <p>Upcoming environmental competitions for schools and colleges.</p>
              </div>
              <div className="competition-details-grid">
                {competitions.map((competition) => (
                  <div className="competition-detail-card" key={competition.title}>
                    <div className="competition-detail-top">
                      <span className="competition-detail-icon"><KarmaIcon icon={competition.icon} size={18} /></span>
                      <span className="competition-status">Upcoming</span>
                    </div>
                    <h3>{competition.title}</h3>
                    <div className="competition-detail-row">
                      <span>College</span>
                      <strong>{competition.college}</strong>
                    </div>
                    <div className="competition-detail-row">
                      <span>Date</span>
                      <strong>{competition.date}</strong>
                    </div>
                    <div className="competition-detail-row">
                      <span>Reward</span>
                      <strong>{competition.reward}</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null}
      </KarmaLogLayout>

      <div className={`success-overlay${showTreeSuccess ? " show" : ""}`}>
        <div className="success-card">
          <div className="success-icon">
            <Check size={30} strokeWidth={2.5} />
          </div>
          <span className="section-kicker">SUBMISSION RECEIVED</span>
          <h2>Tree Added!</h2>
          <p>Your tree has been added to Tree History.</p>
          <div className="verification-points">
            <span><Sprout size={16} /></span>
            <strong>+{KARMA_PER_TREE} Karma Points</strong>
            <small>Status: Pending Verification</small>
          </div>
          <button
            type="button"
            className="dashboard-btn"
            onClick={() => {
              setShowTreeSuccess(false);
              showSection("tree-history");
            }}
          >
            View History
          </button>
        </div>
      </div>

      <div className={`emergency-success-overlay${showIncidentSuccess ? " show" : ""}`}>
        <div className="emergency-success-card">
          <div className="emergency-success-icon">
            <Check size={28} strokeWidth={2.5} />
          </div>
          <span>REPORT SUBMITTED</span>
          <h2>Report Submitted Successfully!</h2>
          <p>Your environmental incident report has been submitted.</p>
          <button
            type="button"
            className="emergency-success-btn"
            onClick={() => setShowIncidentSuccess(false)}
          >
            Continue
          </button>
        </div>
      </div>
    </>
  );
}
