"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { ActivityDashboardConfig, KarmaActivity } from "@/lib/activity-config";
import { API_BASE_URL, apiRequest, getToken } from "@/lib/api";
import KarmaLogLayout from "./KarmaLogLayout";
import { useKarmaDomains } from "@/lib/catalog-data";
import { Camera, Check, Lock, MapPin, ShieldCheck, Sparkles } from "lucide-react";

type PhotoItem = { file: File; url: string };

const MAX_PHOTOS = 5;
const MAX_SIZE = 10 * 1024 * 1024;

type Props = { config: ActivityDashboardConfig };

export default function ActivityDashboard({ config }: Props) {
  const [activeId, setActiveId] = useState(config.activities[0].id);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [location, setLocation] = useState("");
  const [locationStatus, setLocationStatus] = useState("");
  const [locationError, setLocationError] = useState(false);
  const [locating, setLocating] = useState(false);
  const [description, setDescription] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [successPoints, setSuccessPoints] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Display metadata (name/icon/points/title/description) comes from the
  // catalog module in the database; the static config keeps only the
  // form field schema, which is UI structure rather than data.
  const catalogDomains = useKarmaDomains();
  const catalogActivities =
    catalogDomains.find((domain) => domain.id === config.domain)?.activities ?? [];
  const activities = config.activities.map((activity) => {
    const catalog = catalogActivities.find((item) => item.id === activity.id);
    return catalog
      ? {
          ...activity,
          name: catalog.name,
          icon: catalog.icon,
          points: catalog.points,
          title: catalog.title,
          description: catalog.description,
        }
      : activity;
  });

  const active = activities.find((activity) => activity.id === activeId) ?? activities[0];

  useEffect(() => {
    return () => {
      photos.forEach((photo) => URL.revokeObjectURL(photo.url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos]);

  const resetForm = () => {
    photos.forEach((photo) => URL.revokeObjectURL(photo.url));
    setPhotos([]);
    setLocation("");
    setLocationStatus("");
    setLocationError(false);
    setDescription("");
    setValues({});
    if (fileRef.current) fileRef.current.value = "";
  };

  const selectActivity = (activity: KarmaActivity) => {
    setActiveId(activity.id);
    resetForm();
  };

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length > MAX_PHOTOS) {
      window.alert(`You can upload maximum ${MAX_PHOTOS} photos.`);
      event.target.value = "";
      return;
    }

    const valid: PhotoItem[] = [];
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        window.alert(`${file.name} is not a valid image.`);
        continue;
      }
      if (file.size > MAX_SIZE) {
        window.alert(`${file.name} is larger than 10 MB.`);
        continue;
      }
      valid.push({ file, url: URL.createObjectURL(file) });
    }

    setPhotos(valid);
  };

  const removePhoto = (url: string) => {
    URL.revokeObjectURL(url);
    setPhotos((current) => current.filter((photo) => photo.url !== url));
    if (fileRef.current) fileRef.current.value = "";
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus("Geolocation is not supported by your browser.");
      setLocationError(true);
      return;
    }

    setLocating(true);
    setLocationStatus("Getting your location…");
    setLocationError(false);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(6);
        const lng = position.coords.longitude.toFixed(6);
        setLocation(`${lat}, ${lng}`);
        setLocationStatus("Location detected successfully.");
        setLocationError(false);
        setLocating(false);
      },
      () => {
        setLocationStatus("Unable to get location. Please allow location access.");
        setLocationError(true);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!photos.length) {
      window.alert("Please upload at least one proof photo.");
      return;
    }
    if (!location) {
      window.alert("Please get your GPS location.");
      return;
    }
    if (description.trim().length < 10) {
      window.alert("Please describe your activity in at least 10 characters.");
      return;
    }

    const titleField = active.fields.find((field) => field.name === "title");
    const title =
      (titleField ? values[titleField.name] : "")?.trim() || active.name;

    const formData = new FormData();
    formData.append("activity_id", active.id);
    formData.append("title", title);
    formData.append("location", location);
    formData.append("description", description.trim());
    formData.append("details", JSON.stringify(values));
    photos.forEach((photo) => formData.append("evidence", photo.file, photo.file.name));

    const token = getToken();

    setSubmitting(true);
    try {
      const saved = await apiRequest<{ karma_points?: number }>(
        `${API_BASE_URL}/api/karma/${config.domain}/submit`,
        {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: formData,
        },
      );

      setSuccessPoints(saved.karma_points ?? active.points);
    } catch (error) {
      const message = (error as Error).message || "Unable to submit this karma.";
      if (/401|unauthor|invalid|expired|credential|token/i.test(message)) {
        window.alert("Please log in to submit your karma.");
        window.location.href = "/login";
        return;
      }
      window.alert(message);
    } finally {
      setSubmitting(false);
    }
  };

  const closeSuccess = () => {
    setSuccessPoints(null);
    resetForm();
  };

  return (
    <>
      <KarmaLogLayout
        domainTitle={config.navTitle ?? config.title.replace(" Dashboard", "")}
        kicker={config.kicker}
        title={active.title}
        description={active.description}
        backHref={config.backHref ?? `/dashboard/karma/${config.domain}`}
        backLabel={config.backLabel ?? `Back to ${config.title.replace(" Dashboard", "")}`}
        sections={activities.map((activity) => ({
          id: activity.id,
          label: activity.name,
          icon: activity.icon,
        }))}
        activeSection={activeId}
        onSectionChange={(id) => {
          const activity = activities.find((item) => item.id === id);
          if (activity) selectActivity(activity);
        }}
        scoreValue={0}
        scoreLevel="Karma Yogi"
      >
        <section className="dashboard-section active">
          <div className="seva-form-card">
            <form onSubmit={handleSubmit}>
              <div className="kl-form-grid">
                <div className="kl-form-media form-section">
                <label className="form-label">
                  <span>1.</span> Upload Proof Photos
                </label>
                <p className="form-help">Upload clear photos as proof of your activity.</p>

                <label className="upload-box js-upload-box">
                  <div className="upload-icon"><Camera size={22} /></div>
                  <div className="upload-title">{photos.length ? "Add More Photos" : "Select Photos"}</div>
                  <div className="upload-subtitle">JPG, JPEG or PNG · Max 10 MB · Up to {MAX_PHOTOS} photos</div>
                  <input
                    ref={fileRef}
                    type="file"
                    className="js-photo-input"
                    accept="image/jpeg,image/png,image/jpg"
                    multiple
                    hidden
                    onChange={handleFiles}
                  />
                </label>

                <div className="seva-photo-grid">
                  {photos.map((photo) => (
                    <div className="seva-photo-preview" key={photo.url}>
                      <img src={photo.url} alt="Proof photo" />
                      <button
                        type="button"
                        className="remove-seva-photo"
                        onClick={() => removePhoto(photo.url)}
                        aria-label="Remove photo"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

                <div className="kl-form-fields">
              {active.fields.map((field, index) => (
                <div className="form-section" key={field.name}>
                  <label className="form-label">
                    <span>{index + 2}.</span> {field.label}
                  </label>
                  {field.help ? <p className="form-help">{field.help}</p> : null}

                  {field.type === "select" ? (
                    <select
                      className="tree-input"
                      required
                      value={values[field.name] ?? ""}
                      onChange={(event) =>
                        setValues((current) => ({ ...current, [field.name]: event.target.value }))
                      }
                    >
                      {field.options?.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className="tree-input"
                      type={field.type}
                      placeholder={field.placeholder}
                      min={field.min}
                      step={field.step}
                      required
                      value={values[field.name] ?? ""}
                      onChange={(event) =>
                        setValues((current) => ({ ...current, [field.name]: event.target.value }))
                      }
                    />
                  )}
                </div>
              ))}

              <div className="form-section">
                <label className="form-label">
                  <span>{active.fields.length + 2}.</span> GPS Location
                </label>
                <p className="form-help">Tell us where this activity took place.</p>
                <div className="location-row">
                  <input
                    className="tree-input"
                    placeholder="Your activity location"
                    readOnly
                    required
                    value={location}
                  />
                  <button type="button" className="location-btn" onClick={useMyLocation} disabled={locating}>
                    <MapPin size={14} /> {locating ? "Getting Location…" : "Get Location"}
                  </button>
                </div>
                <div className={`location-status${locationError ? " error" : ""}`}>{locationStatus}</div>
              </div>

              <div className="form-section">
                <label className="form-label">
                  <span>{active.fields.length + 3}.</span> Describe Your Contribution
                </label>
                <p className="form-help">Tell us a little about your activity.</p>
                <textarea
                  className="tree-input tree-textarea"
                  maxLength={500}
                  rows={5}
                  placeholder="Describe what you did, who it helped and how it made a difference…"
                  required
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
                <div className="character-count">
                  <span>{description.length}</span> / 500
                </div>
              </div>

              <div className="verification-info">
                <div className="verification-icon"><ShieldCheck size={20} /></div>
                <div>
                  <h3>AI Verification</h3>
                  <p>
                    Our Karma AI will analyze your photos, location and contribution details to verify your
                    Karma.
                  </p>
                </div>
              </div>
                </div>
              </div>

              <div className="kl-form-footer">
              <button type="submit" className="submit-btn" disabled={submitting}>
                <span>{submitting ? "Submitting…" : "Submit for Verification"}</span>
                {submitting ? <span className="kc-spin">⟳</span> : null}
              </button>

              <p className="secure-note"><Lock size={12} /> Your submission is securely processed for Karma verification.</p>
              </div>
            </form>
          </div>
        </section>
      </KarmaLogLayout>

      <div className="success-overlay" style={{ display: successPoints !== null ? "flex" : "none" }}>
        <div className="success-card">
          <div className="success-icon">
            <Check size={30} strokeWidth={2.5} />
          </div>
          <span className="section-kicker">SUBMISSION RECEIVED</span>
          <h2>Karma Submitted!</h2>
          <p>Your activity has been submitted and is now awaiting verification.</p>
          <div className="verification-points">
            <span><Sparkles size={16} /></span>
            <strong>+{successPoints ?? active.points} Mudrā</strong>
            <small>Status: Pending Verification</small>
          </div>
          <button type="button" className="dashboard-btn" onClick={closeSuccess}>
            Continue
          </button>
        </div>
      </div>
    </>
  );
}
