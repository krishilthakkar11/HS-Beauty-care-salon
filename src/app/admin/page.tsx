"use client";

import { useState, useEffect, useRef } from "react";
import "./admin.css";
import ImageCropModal from "@/components/ImageCropModal";

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"services" | "bridal" | "gallery" | "reviews" | "founder">("services");
  const [toast, setToast] = useState<string | null>(null);

  // Data States
  const [services, setServices] = useState<any[]>([]);
  const [bridal, setBridal] = useState<any[]>([]);
  const [gallery, setGallery] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [founder, setFounder] = useState<any>({});
  const [settings, setSettings] = useState<any>({});

  // Edit / Form States
  const [newService, setNewService] = useState({ name: "", category: "Hair", price: "", duration: "", description: "", show_on_home: true });
  const [newBridal, setNewBridal] = useState({ title: "", subtitle: "", badge: "", price: "", featuresText: "" });
  const [newGallery, setNewGallery] = useState({ title: "", category: "Ambiance", image: "", type: "image" as "image" | "video", show_on_home: true });
  const [newReview, setNewReview] = useState({ name: "", role: "Client", rating: 5, text: "", date: "Recently" });
  const [uploading, setUploading] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editingBridalId, setEditingBridalId] = useState<string | null>(null);
  const [draggedServiceIdx, setDraggedServiceIdx] = useState<number | null>(null);
  const [dragOverServiceIdx, setDragOverServiceIdx] = useState<number | null>(null);

  // Gallery category management
  const [galleryCategories, setGalleryCategories] = useState<string[]>(["Bridal", "Hair", "Nails"]);
  const [newCategoryInput, setNewCategoryInput] = useState("");
  const allGalleryCategories = [...new Set([...galleryCategories, ...gallery.map((g) => g.category).filter(Boolean)])];

  // Service category management
  const [serviceCategories, setServiceCategories] = useState<string[]>(["Hair", "Skin", "Nails", "Makeup"]);
  const [newServiceCategoryInput, setNewServiceCategoryInput] = useState("");
  const allServiceCategories = [...new Set([...serviceCategories, ...services.map((s) => s.category).filter(Boolean)])];

  // Image crop modal state
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState("");
  const [cropContext, setCropContext] = useState<"founder" | "gallery">("founder");
  const founderFileRef = useRef<HTMLInputElement>(null);

  // Batch gallery files upload state (Max 10 files)
  const MAX_BATCH_UPLOAD = 10;
  const [selectedGalleryFiles, setSelectedGalleryFiles] = useState<{ file: File; previewUrl: string; type: "image" | "video" }[]>([]);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number; currentFileName?: string } | null>(null);
  const galleryFileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Check saved session
  useEffect(() => {
    const saved = localStorage.getItem("hs_admin_auth");
    const token = localStorage.getItem("hs_admin_token");
    if (saved === "true" && token) {
      setIsAuthenticated(true);
      loadAllData();
    } else {
      handleLogout();
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return alert("Please enter both username and password");
    setLoginLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (data.success) {
        setIsAuthenticated(true);
        localStorage.setItem("hs_admin_auth", "true");
        if (data.token) localStorage.setItem("hs_admin_token", data.token);
        loadAllData();
        showToast(`Welcome back, ${data.username || "Admin"}!`);
      } else {
        alert(data.message || "Invalid username or password");
      }
    } catch (err) {
      alert("Login failed. Please check your connection.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("hs_admin_auth");
    localStorage.removeItem("hs_admin_token");
    setIsAuthenticated(false);
  };

  // ── Auth helper — attaches the admin token to every write request ──
  const adminPost = (url: string, options: RequestInit = {}) => {
    const token =
      typeof window !== "undefined"
        ? (localStorage.getItem("hs_admin_token") ?? "")
        : "";
    return fetch(url, {
      ...options,
      headers: {
        ...((options.headers as Record<string, string>) ?? {}),
        "x-admin-token": token,
      },
    });
  };

  const loadAllData = async () => {
    try {
      const [sRes, bRes, gRes, rRes, fRes] = await Promise.all([
        fetch("/api/admin/services", { cache: "no-store" }),
        fetch("/api/admin/bridal", { cache: "no-store" }),
        fetch("/api/admin/gallery", { cache: "no-store" }),
        fetch("/api/admin/reviews", { cache: "no-store" }),
        fetch("/api/admin/founder", { cache: "no-store" }),
      ]);
      if (sRes.ok) setServices(await sRes.json());
      if (bRes.ok) setBridal(await bRes.json());
      if (gRes.ok) setGallery(await gRes.json());
      if (rRes.ok) setReviews(await rRes.json());
      if (fRes.ok) {
        const fData = await fRes.json();
        setFounder(fData.founder || {});
        setSettings(fData.settings || {});
      }
    } catch (e) {
      console.error("Failed to load CMS data", e);
    }
  };

  // Handle File Upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, callback: (url: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await adminPost("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success) {
        callback(data.url);
        showToast("File uploaded successfully!");
      } else {
        alert(data.error || "Upload failed");
      }
    } catch (err) {
      alert("Error uploading file");
    } finally {
      setUploading(false);
    }
  };

  // Upload a Blob (from crop) instead of a file input event
  const handleBlobUpload = async (blob: Blob, callback: (url: string) => void) => {
    setUploading(true);
    const formData = new FormData();
    formData.append("file", blob, `cropped_${Date.now()}.jpg`);
    try {
      const res = await adminPost("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success) {
        callback(data.url);
        showToast("Image cropped & uploaded!");
      } else {
        alert(data.error || "Upload failed");
      }
    } catch (err) {
      alert("Error uploading cropped image");
    } finally {
      setUploading(false);
    }
  };

  // Founder image: open file picker → show crop modal
  const handleFounderImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setCropImageSrc(objectUrl);
    setCropContext("founder");
    setCropModalOpen(true);
    // Reset file input so same file can be re-picked
    e.target.value = "";
  };

  // Category management
  const handleAddCategory = () => {
    const cat = newCategoryInput.trim();
    if (!cat) return;
    if (allGalleryCategories.some((c) => c.toLowerCase() === cat.toLowerCase())) {
      return alert("Category already exists!");
    }
    setGalleryCategories([...galleryCategories, cat]);
    setNewCategoryInput("");
    showToast(`Category "${cat}" added!`);
  };

  const handleDeleteCategory = (cat: string) => {
    const inUse = gallery.filter((g) => g.category.toLowerCase() === cat.toLowerCase());
    const promptMsg = inUse.length > 0
      ? `Delete category "${cat}"? ${inUse.length} gallery image(s) will be reassigned to "${allGalleryCategories.filter(c => c.toLowerCase() !== cat.toLowerCase())[0] || "General"}".`
      : `Delete category "${cat}"?`;
    if (!confirm(promptMsg)) return;

    const remaining = allGalleryCategories.filter((c) => c.toLowerCase() !== cat.toLowerCase());
    setGalleryCategories(remaining);

    if (inUse.length > 0) {
      const fallbackCat = remaining[0] || "General";
      const updatedGallery = gallery.map((g) =>
        g.category.toLowerCase() === cat.toLowerCase() ? { ...g, category: fallbackCat } : g
      );
      handleSaveGallery(updatedGallery);
      showToast(`Category "${cat}" deleted!`);
    } else {
      showToast(`Category "${cat}" removed.`);
    }
  };

  // Service category management actions
  const handleAddServiceCategory = () => {
    const cat = newServiceCategoryInput.trim();
    if (!cat) return;
    if (allServiceCategories.some((c) => c.toLowerCase() === cat.toLowerCase())) {
      return alert("Category already exists!");
    }
    setServiceCategories([...serviceCategories, cat]);
    setNewServiceCategoryInput("");
    showToast(`Service category "${cat}" added!`);
  };

  const handleDeleteServiceCategory = (cat: string) => {
    const inUse = services.filter((s) => s.category.toLowerCase() === cat.toLowerCase());
    const promptMsg = inUse.length > 0
      ? `Delete category "${cat}"? ${inUse.length} service(s) will be reassigned to "${allServiceCategories.filter(c => c.toLowerCase() !== cat.toLowerCase())[0] || "General"}".`
      : `Delete category "${cat}"?`;
    if (!confirm(promptMsg)) return;

    const remaining = allServiceCategories.filter((c) => c.toLowerCase() !== cat.toLowerCase());
    setServiceCategories(remaining);

    if (inUse.length > 0) {
      const fallbackCat = remaining[0] || "General";
      const updatedServices = services.map((s) =>
        s.category.toLowerCase() === cat.toLowerCase() ? { ...s, category: fallbackCat } : s
      );
      handleSaveServices(updatedServices);
      showToast(`Service category "${cat}" deleted!`);
    } else {
      showToast(`Service category "${cat}" removed.`);
    }
  };

  // Services Actions
  const handleSaveServices = async (updated: any[]) => {
    try {
      const res = await adminPost("/api/admin/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (res.status === 401) {
        alert("Your session expired or token is missing. Please log in again.");
        handleLogout();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return alert(data.error ? `Failed to save services: ${data.error}` : "Failed to save services.");
      setServices(updated);
      showToast("Services saved!");
    } catch (e) {
      alert("Network error saving services.");
    }
  };

  const handleAddService = () => {
    if (!newService.name) return alert("Please provide a service name");
    const item = { ...newService, id: `srv-${Date.now()}` };
    handleSaveServices([...services, item]);
    setNewService({ name: "", category: "Hair", price: "", duration: "", description: "", show_on_home: true });
  };

  const handleEditService = (id: string, field: string, value: string) => {
    setServices((prev) => prev.map((s) => s.id === id ? { ...s, [field]: value } : s));
  };

  const handleSaveEditService = () => {
    handleSaveServices(services);
    setEditingServiceId(null);
  };

  const handleDeleteService = (id: string) => {
    if (confirm("Delete this service?")) {
      handleSaveServices(services.filter((s) => s.id !== id));
    }
  };

  // Bridal Actions
  const handleSaveBridal = async (updated: any[]) => {
    try {
      const res = await adminPost("/api/admin/bridal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (res.status === 401) {
        alert("Your session expired or token is missing. Please log in again.");
        handleLogout();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return alert(data.error ? `Failed to save bridal packages: ${data.error}` : "Failed to save bridal packages.");
      setBridal(updated);
      showToast("Bridal packages saved!");
    } catch (e) {
      alert("Network error saving bridal packages.");
    }
  };

  const handleAddBridal = () => {
    if (!newBridal.title) return alert("Please provide a package title");
    const features = newBridal.featuresText.split("\n").map((f) => f.trim()).filter(Boolean);
    const item = {
      id: `bdl-${Date.now()}`,
      title: newBridal.title,
      subtitle: newBridal.subtitle,
      badge: newBridal.badge,
      price: newBridal.price?.trim() || "",
      features: features.length ? features : ["Full Makeover", "Hair Styling"],
    };
    handleSaveBridal([...bridal, item]);
    setNewBridal({ title: "", subtitle: "", badge: "", price: "", featuresText: "" });
  };

  const handleDeleteBridal = (id: string) => {
    if (confirm("Delete this bridal package?")) {
      handleSaveBridal(bridal.filter((b) => b.id !== id));
    }
  };

  const handleEditBridal = (id: string, field: string, value: any) => {
    setBridal((prev) => prev.map((b) => b.id === id ? { ...b, [field]: value } : b));
  };

  const handleSaveEditBridal = () => {
    handleSaveBridal(bridal);
    setEditingBridalId(null);
  };

  // Gallery Actions
  const handleSaveGallery = async (updated: any[]) => {
    try {
      const res = await adminPost("/api/admin/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (res.status === 401) {
        alert("Your session expired or token is missing. Please log in again.");
        handleLogout();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return alert(data.error ? `Failed to save gallery: ${data.error}` : "Failed to save gallery.");
      setGallery(updated);
      showToast("Gallery updated!");
    } catch (e) {
      alert("Network error saving gallery.");
    }
  };

  // ── Gallery Batch File Handlers (Max 10 files) ──
  const handleGalleryFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFiles = Array.from(e.target.files || []);
    if (rawFiles.length === 0) return;

    if (rawFiles.length > MAX_BATCH_UPLOAD) {
      alert(
        `You selected ${rawFiles.length} files. A maximum of ${MAX_BATCH_UPLOAD} files can be uploaded at once to ensure fast and reliable uploads. Please select up to ${MAX_BATCH_UPLOAD} files.`
      );
      if (galleryFileInputRef.current) galleryFileInputRef.current.value = "";
      return;
    }

    // Revoke any previous preview URLs to free memory
    selectedGalleryFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));

    const mapped = rawFiles.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
      type: (file.type.startsWith("video/") ? "video" : "image") as "image" | "video",
    }));

    setSelectedGalleryFiles(mapped);
  };

  const handleRemoveSelectedGalleryFile = (index: number) => {
    setSelectedGalleryFiles((prev) => {
      const removed = prev[index];
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      const next = prev.filter((_, i) => i !== index);
      if (next.length === 0 && galleryFileInputRef.current) {
        galleryFileInputRef.current.value = "";
      }
      return next;
    });
  };

  const handleClearSelectedGalleryFiles = () => {
    selectedGalleryFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setSelectedGalleryFiles([]);
    if (galleryFileInputRef.current) galleryFileInputRef.current.value = "";
  };

  const handleUploadAndAddBatchGallery = async () => {
    if (selectedGalleryFiles.length === 0) {
      return alert("Please select at least one photo or video to upload.");
    }

    setUploading(true);
    setUploadProgress({ current: 0, total: selectedGalleryFiles.length });

    const newItems: any[] = [];
    const failedNames: string[] = [];

    for (let i = 0; i < selectedGalleryFiles.length; i++) {
      const item = selectedGalleryFiles[i];
      setUploadProgress({
        current: i + 1,
        total: selectedGalleryFiles.length,
        currentFileName: item.file.name,
      });

      try {
        const formData = new FormData();
        formData.append("file", item.file);

        const res = await adminPost("/api/admin/upload", { method: "POST", body: formData });
        const data = await res.json();

        if (res.ok && data.success && data.url) {
          const baseTitle = newGallery.title.trim() || "Salon Highlight";
          const itemTitle =
            selectedGalleryFiles.length > 1 && newGallery.title.trim()
              ? `${baseTitle} (${i + 1})`
              : baseTitle;

          newItems.push({
            id: `gal-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
            title: itemTitle,
            category: newGallery.category || "General",
            image: data.url,
            type: item.type,
            show_on_home: newGallery.show_on_home !== false,
          });
        } else {
          failedNames.push(item.file.name);
        }
      } catch (err) {
        failedNames.push(item.file.name);
      }
    }

    // Clean up preview object URLs
    selectedGalleryFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setSelectedGalleryFiles([]);
    if (galleryFileInputRef.current) galleryFileInputRef.current.value = "";
    setUploading(false);
    setUploadProgress(null);

    if (newItems.length > 0) {
      const updatedGallery = [...gallery, ...newItems];
      await handleSaveGallery(updatedGallery);
      setNewGallery((prev) => ({ ...prev, title: "" }));

      if (failedNames.length === 0) {
        showToast(
          `Successfully uploaded & added ${newItems.length} item${newItems.length > 1 ? "s" : ""} to Gallery!`
        );
      } else {
        alert(
          `Uploaded ${newItems.length} item(s) successfully.\n${failedNames.length} file(s) failed: ${failedNames.join(", ")}`
        );
      }
    } else {
      alert("Failed to upload files. Please check file sizes (under 100MB) and your network connection.");
    }
  };

  const handleDeleteGallery = (id: string) => {
    if (confirm("Delete this gallery image?")) {
      handleSaveGallery(gallery.filter((g) => g.id !== id));
    }
  };

  // Reviews Actions
  const handleSaveReviews = async (updated: any[]) => {
    try {
      const res = await adminPost("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (res.status === 401) {
        alert("Your session expired or token is missing. Please log in again.");
        handleLogout();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return alert(data.error ? `Failed to save reviews: ${data.error}` : "Failed to save reviews.");
      setReviews(updated);
      showToast("Reviews updated!");
    } catch (e) {
      alert("Network error saving reviews.");
    }
  };

  const handleAddReview = () => {
    if (!newReview.name || !newReview.text) return alert("Please provide client name and review text");
    const item = { ...newReview, id: `rev-${Date.now()}` };
    handleSaveReviews([...reviews, item]);
    setNewReview({ name: "", role: "Client", rating: 5, text: "", date: "Recently" });
  };

  const handleDeleteReview = (id: string) => {
    if (confirm("Delete this review?")) {
      handleSaveReviews(reviews.filter((r) => r.id !== id));
    }
  };

  // Founder & Settings Actions
  const handleSaveFounderSettings = async () => {
    try {
      const res = await adminPost("/api/admin/founder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ founder, settings }),
      });
      if (res.status === 401) {
        alert("Your session expired or token is missing. Please log in again.");
        handleLogout();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return alert(data.error ? `Failed to save settings: ${data.error}` : "Failed to save settings.");
      showToast("Founder bio & salon settings saved!");
    } catch (e) {
      alert("Network error saving settings.");
    }
  };

  // ── Login Gate ──
  if (!isAuthenticated) {
    return (
      <div className="admin-login-wrap">
        <div className="admin-login-card">
          <h2>HS Beauty Care</h2>
          <p>Admin Content Management Portal</p>
          <form onSubmit={handleLogin}>
            <div className="admin-form-group">
              <label>Username</label>
              <input
                type="text"
                className="admin-input"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
                autoComplete="username"
              />
            </div>
            <div className="admin-form-group">
              <label>Password</label>
              <input
                type="password"
                className="admin-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
            <button
              type="submit"
              className="admin-btn admin-btn-primary"
              style={{ width: "100%", justifyContent: "center" }}
              disabled={loginLoading}
            >
              {loginLoading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-root">
      {/* Top Bar */}
      <header className="admin-header">
        <div className="admin-brand">
          <h1>HS Beauty Care</h1>
          <span className="admin-badge">Admin CMS</span>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <a href="/" target="_blank" className="admin-btn admin-btn-outline">
            👁️ View Live Site
          </a>
          <button onClick={handleLogout} className="admin-btn admin-btn-danger">
            Logout
          </button>
        </div>
      </header>

      {/* Tabs */}
      <nav className="admin-nav-tabs">
        <button className={`admin-tab-btn ${activeTab === "services" ? "active" : ""}`} onClick={() => setActiveTab("services")}>
          ✂️ Services ({services.length})
        </button>
        <button className={`admin-tab-btn ${activeTab === "bridal" ? "active" : ""}`} onClick={() => setActiveTab("bridal")}>
          👑 Bridal Packages ({bridal.length})
        </button>
        <button className={`admin-tab-btn ${activeTab === "gallery" ? "active" : ""}`} onClick={() => setActiveTab("gallery")}>
          🖼️ Gallery ({gallery.length})
        </button>
        <button className={`admin-tab-btn ${activeTab === "reviews" ? "active" : ""}`} onClick={() => setActiveTab("reviews")}>
          ⭐ Reviews ({reviews.length})
        </button>
        <button className={`admin-tab-btn ${activeTab === "founder" ? "active" : ""}`} onClick={() => setActiveTab("founder")}>
          👤 Founder &amp; Settings
        </button>
      </nav>

      {/* Content Container */}
      <main className="admin-container">

        {/* ── TAB 1: SERVICES ── */}
        {activeTab === "services" && (
          <div>
            {/* Category Management */}
            <div className="admin-card">
              <div className="admin-card-header">
                <h3 className="admin-card-title">Service Categories</h3>
              </div>
              <p style={{ fontSize: 12, color: "#6b5665", margin: "0 0 12px" }}>
                Manage the filter categories for your services. Click ✕ to remove any category.
              </p>
              <div className="category-chips-wrap">
                {allServiceCategories.map((cat) => (
                  <span key={cat} className="category-chip">
                    {cat}
                    <button className="category-chip-delete" onClick={() => handleDeleteServiceCategory(cat)} title={`Delete ${cat}`}>✕</button>
                  </span>
                ))}
                <span className="category-add-inline">
                  <input
                    type="text"
                    placeholder="New category..."
                    value={newServiceCategoryInput}
                    onChange={(e) => setNewServiceCategoryInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddServiceCategory()}
                  />
                  <button onClick={handleAddServiceCategory}>+ Add</button>
                </span>
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-card-header">
                <h3 className="admin-card-title">Add New Service</h3>
              </div>
              <div className="admin-grid-3">
                <div className="admin-form-group">
                  <label>Service Name</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. Keratin Glow Treatment"
                    value={newService.name}
                    onChange={(e) => setNewService({ ...newService, name: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Category</label>
                  <select
                    className="admin-select"
                    value={newService.category}
                    onChange={(e) => setNewService({ ...newService, category: e.target.value })}
                  >
                    {allServiceCategories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div className="admin-form-group">
                  <label>Price (Optional)</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. ₹2,500"
                    value={newService.price}
                    onChange={(e) => setNewService({ ...newService, price: e.target.value })}
                  />
                </div>
              </div>
              <div className="admin-grid-2">
                <div className="admin-form-group">
                  <label>Duration (Optional)</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. 60 mins"
                    value={newService.duration}
                    onChange={(e) => setNewService({ ...newService, duration: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Short Description</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. Intensive hydration ritual for silk finish"
                    value={newService.description}
                    onChange={(e) => setNewService({ ...newService, description: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 12 }}>
                <label className="admin-home-toggle-label">
                  <input
                    type="checkbox"
                    checked={newService.show_on_home}
                    onChange={(e) => setNewService({ ...newService, show_on_home: e.target.checked })}
                  />
                  <span>🏠 Show on Home Page</span>
                </label>
              </div>
              <button onClick={handleAddService} className="admin-btn admin-btn-primary">
                + Add Service
              </button>
            </div>

            <div className="admin-card">
              <div className="admin-card-header">
                <h3 className="admin-card-title">Current Services ({services.length})</h3>
                <span style={{ fontSize: 11, color: "#9c8493" }}>⠿ Drag to reorder</span>
              </div>
              {services.map((s, idx) => (
                <div
                  key={s.id || idx}
                  className={`admin-item-row admin-draggable ${dragOverServiceIdx === idx ? "drag-over" : ""} ${draggedServiceIdx === idx ? "dragging" : ""}`}
                  draggable={editingServiceId !== s.id}
                  onDragStart={(e) => {
                    setDraggedServiceIdx(idx);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    setDragOverServiceIdx(idx);
                  }}
                  onDragLeave={() => setDragOverServiceIdx(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (draggedServiceIdx === null || draggedServiceIdx === idx) {
                      setDraggedServiceIdx(null);
                      setDragOverServiceIdx(null);
                      return;
                    }
                    const reordered = [...services];
                    const [moved] = reordered.splice(draggedServiceIdx, 1);
                    reordered.splice(idx, 0, moved);
                    setDraggedServiceIdx(null);
                    setDragOverServiceIdx(null);
                    handleSaveServices(reordered);
                  }}
                  onDragEnd={() => { setDraggedServiceIdx(null); setDragOverServiceIdx(null); }}
                  style={{ flexDirection: editingServiceId === s.id ? "column" : undefined, alignItems: editingServiceId === s.id ? "stretch" : undefined }}
                >
                  {editingServiceId === s.id ? (
                    /* ── Inline Edit Mode ── */
                    <>
                      <div className="admin-grid-3" style={{ marginBottom: 12 }}>
                        <div className="admin-form-group" style={{ marginBottom: 0 }}>
                          <label>Service Name</label>
                          <input
                            type="text"
                            className="admin-input"
                            value={s.name}
                            onChange={(e) => handleEditService(s.id, "name", e.target.value)}
                          />
                        </div>
                        <div className="admin-form-group" style={{ marginBottom: 0 }}>
                          <label>Category</label>
                          <select
                            className="admin-select"
                            value={s.category}
                            onChange={(e) => handleEditService(s.id, "category", e.target.value)}
                          >
                            {allServiceCategories.map((cat) => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>
                        <div className="admin-form-group" style={{ marginBottom: 0 }}>
                          <label>Price (Optional)</label>
                          <input
                            type="text"
                            className="admin-input"
                            placeholder="e.g. ₹2,500"
                            value={s.price || ""}
                            onChange={(e) => handleEditService(s.id, "price", e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="admin-grid-2" style={{ marginBottom: 12 }}>
                        <div className="admin-form-group" style={{ marginBottom: 0 }}>
                          <label>Duration</label>
                          <input
                            type="text"
                            className="admin-input"
                            placeholder="e.g. 60 mins"
                            value={s.duration || ""}
                            onChange={(e) => handleEditService(s.id, "duration", e.target.value)}
                          />
                        </div>
                        <div className="admin-form-group" style={{ marginBottom: 0 }}>
                          <label>Description</label>
                          <input
                            type="text"
                            className="admin-input"
                            value={s.description || ""}
                            onChange={(e) => handleEditService(s.id, "description", e.target.value)}
                          />
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                        <button onClick={() => setEditingServiceId(null)} className="admin-btn admin-btn-outline" style={{ padding: "6px 14px" }}>
                          Cancel
                        </button>
                        <button onClick={handleSaveEditService} className="admin-btn admin-btn-primary" style={{ padding: "6px 14px" }}>
                          ✓ Save Changes
                        </button>
                      </div>
                    </>
                  ) : (
                    /* ── Normal View Mode ── */
                    <>
                      <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 0 }}>
                        <span className="admin-drag-handle" title="Drag to reorder">☰</span>
                        <div className="admin-item-info" style={{ flex: 1, minWidth: 0 }}>
                          <h4>{s.name}</h4>
                          <p>{s.description || "No description"} {s.duration ? `• ${s.duration}` : ""}</p>
                        </div>
                      </div>
                      <div className="admin-item-meta">
                        <button
                          className={`admin-home-toggle ${s.show_on_home !== false ? "active" : ""}`}
                          title={s.show_on_home !== false ? "Shown on Home Page — click to hide" : "Hidden from Home Page — click to show"}
                          onClick={() => {
                            const updated = services.map((srv) =>
                              srv.id === s.id ? { ...srv, show_on_home: !(srv.show_on_home !== false) } : srv
                            );
                            handleSaveServices(updated);
                          }}
                        >
                          🏠
                        </button>
                        <span className="admin-tag">{s.category}</span>
                        <span className="admin-price">{s.price || "—"}</span>
                        <button onClick={() => setEditingServiceId(s.id)} className="admin-btn admin-btn-outline" style={{ padding: "6px 12px" }}>
                          Edit
                        </button>
                        <button onClick={() => handleDeleteService(s.id)} className="admin-btn admin-btn-danger" style={{ padding: "6px 12px" }}>
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── TAB 2: BRIDAL PACKAGES ── */}
        {activeTab === "bridal" && (
          <div>
            <div className="admin-card">
              <div className="admin-card-header">
                <h3 className="admin-card-title">Add New Bridal Package</h3>
              </div>
              <div className="admin-grid-3">
                <div className="admin-form-group">
                  <label>Package Title</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. Royal Rajputana Bridal"
                    value={newBridal.title}
                    onChange={(e) => setNewBridal({ ...newBridal, title: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Subtitle / Occasion</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. For the Main Wedding Day"
                    value={newBridal.subtitle}
                    onChange={(e) => setNewBridal({ ...newBridal, subtitle: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Starting Price (Optional)</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. ₹35,000 (or leave empty)"
                    value={newBridal.price}
                    onChange={(e) => setNewBridal({ ...newBridal, price: e.target.value })}
                  />
                </div>
              </div>
              <div className="admin-grid-2">
                <div className="admin-form-group">
                  <label>Badge (Optional)</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. Signature, Most Popular, Luxe"
                    value={newBridal.badge}
                    onChange={(e) => setNewBridal({ ...newBridal, badge: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>What&apos;s Included (1 feature per line)</label>
                  <textarea
                    className="admin-textarea"
                    placeholder={"HD / Airbrush Bridal Makeup\nSignature Royal Hair Styling\nPre-Bridal Glow Ritual"}
                    value={newBridal.featuresText}
                    onChange={(e) => setNewBridal({ ...newBridal, featuresText: e.target.value })}
                  />
                </div>
              </div>
              <button onClick={handleAddBridal} className="admin-btn admin-btn-primary">
                + Add Bridal Package
              </button>
            </div>

            <div className="admin-card">
              <div className="admin-card-header">
                <h3 className="admin-card-title">Existing Bridal Packages ({bridal.length})</h3>
              </div>
              {bridal.map((b, idx) => (
                <div key={b.id || idx} className="admin-item-row" style={{ alignItems: "flex-start", flexDirection: editingBridalId === b.id ? "column" : undefined }}>
                  {editingBridalId === b.id ? (
                    /* ── Inline Edit Mode ── */
                    <>
                      <div className="admin-grid-3" style={{ marginBottom: 12, width: "100%" }}>
                        <div className="admin-form-group" style={{ marginBottom: 0 }}>
                          <label>Package Title</label>
                          <input
                            type="text"
                            className="admin-input"
                            value={b.title}
                            onChange={(e) => handleEditBridal(b.id, "title", e.target.value)}
                          />
                        </div>
                        <div className="admin-form-group" style={{ marginBottom: 0 }}>
                          <label>Subtitle / Occasion</label>
                          <input
                            type="text"
                            className="admin-input"
                            value={b.subtitle || ""}
                            onChange={(e) => handleEditBridal(b.id, "subtitle", e.target.value)}
                          />
                        </div>
                        <div className="admin-form-group" style={{ marginBottom: 0 }}>
                          <label>Starting Price (Optional)</label>
                          <input
                            type="text"
                            className="admin-input"
                            placeholder="e.g. ₹35,000"
                            value={b.price || ""}
                            onChange={(e) => handleEditBridal(b.id, "price", e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="admin-grid-2" style={{ marginBottom: 12, width: "100%" }}>
                        <div className="admin-form-group" style={{ marginBottom: 0 }}>
                          <label>Badge (Optional)</label>
                          <input
                            type="text"
                            className="admin-input"
                            placeholder="e.g. Signature, Most Popular"
                            value={b.badge || ""}
                            onChange={(e) => handleEditBridal(b.id, "badge", e.target.value)}
                          />
                        </div>
                        <div className="admin-form-group" style={{ marginBottom: 0 }}>
                          <label>What&apos;s Included (1 feature per line)</label>
                          <textarea
                            className="admin-textarea"
                            value={(b.features || []).join("\n")}
                            onChange={(e) => handleEditBridal(b.id, "features", e.target.value.split("\n").map((f: string) => f.trim()).filter(Boolean))}
                          />
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", width: "100%" }}>
                        <button onClick={() => setEditingBridalId(null)} className="admin-btn admin-btn-outline" style={{ padding: "6px 14px" }}>
                          Cancel
                        </button>
                        <button onClick={handleSaveEditBridal} className="admin-btn admin-btn-primary" style={{ padding: "6px 14px" }}>
                          ✓ Save Changes
                        </button>
                      </div>
                    </>
                  ) : (
                    /* ── Normal View Mode ── */
                    <>
                      <div className="admin-item-info">
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <h4>{b.title}</h4>
                          {b.badge && <span className="admin-tag">{b.badge}</span>}
                        </div>
                        <p style={{ color: "#d94680", marginBottom: 6 }}>{b.subtitle}</p>
                        <ul style={{ margin: "6px 0 0 16px", padding: 0, fontSize: 12, color: "#6b5665" }}>
                          {b.features?.map((f: string, i: number) => (
                            <li key={i}>{f}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="admin-item-meta">
                        <span className="admin-price">{b.price ? b.price : "Price on Request"}</span>
                        <button onClick={() => setEditingBridalId(b.id)} className="admin-btn admin-btn-outline" style={{ padding: "6px 12px" }}>
                          Edit
                        </button>
                        <button onClick={() => handleDeleteBridal(b.id)} className="admin-btn admin-btn-danger" style={{ padding: "6px 12px" }}>
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── TAB 3: GALLERY ── */}
        {activeTab === "gallery" && (
          <div>
            {/* Category Management */}
            <div className="admin-card">
              <div className="admin-card-header">
                <h3 className="admin-card-title">Gallery Categories</h3>
              </div>
              <p style={{ fontSize: 12, color: "#6b5665", margin: "0 0 12px" }}>
                Manage the filter categories shown on the gallery. Click ✕ to delete any category.
              </p>
              <div className="category-chips-wrap">
                {allGalleryCategories.map((cat) => (
                  <span key={cat} className="category-chip">
                    {cat}
                    <button className="category-chip-delete" onClick={() => handleDeleteCategory(cat)} title={`Delete ${cat}`}>✕</button>
                  </span>
                ))}
                <span className="category-add-inline">
                  <input
                    type="text"
                    placeholder="New category..."
                    value={newCategoryInput}
                    onChange={(e) => setNewCategoryInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddCategory()}
                  />
                  <button onClick={handleAddCategory}>+ Add</button>
                </span>
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-card-header">
                <div>
                  <h3 className="admin-card-title">Add Photos & Videos to Gallery</h3>
                  <p style={{ fontSize: 12, color: "#6b5665", margin: "4px 0 0" }}>
                    Upload up to 10 photos or videos at once. Preview before uploading.
                  </p>
                </div>
              </div>

              <div className="admin-grid-3">
                <div className="admin-form-group">
                  <label>Title / Caption (Optional)</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. Bridal Transformation"
                    value={newGallery.title}
                    disabled={uploading}
                    onChange={(e) => setNewGallery({ ...newGallery, title: e.target.value })}
                  />
                  <span style={{ fontSize: 11, color: "#9c8493", display: "block", marginTop: 4 }}>
                    If multiple files, numbered tags (1, 2...) are added automatically.
                  </span>
                </div>

                <div className="admin-form-group">
                  <label>Category Filter Tag</label>
                  <select
                    className="admin-select"
                    value={newGallery.category}
                    disabled={uploading}
                    onChange={(e) => setNewGallery({ ...newGallery, category: e.target.value })}
                  >
                    {allGalleryCategories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="admin-form-group">
                  <label>Choose Photos or Videos</label>
                  <input
                    ref={galleryFileInputRef}
                    type="file"
                    multiple
                    accept="image/*,video/*"
                    className="admin-input"
                    disabled={uploading}
                    onChange={handleGalleryFilesSelected}
                  />
                  <span style={{ fontSize: 11, color: "#d94680", display: "block", marginTop: 4 }}>
                    ✦ Max 10 files at once (images or videos)
                  </span>
                </div>
              </div>

              {/* Selected Files Preview Grid */}
              {selectedGalleryFiles.length > 0 && (
                <div style={{ marginTop: 8, marginBottom: 18 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <span style={{ fontSize: 13, color: "#2a1824", fontWeight: 600 }}>
                      Selected Files ({selectedGalleryFiles.length} of {MAX_BATCH_UPLOAD})
                    </span>
                    {!uploading && (
                      <button
                        type="button"
                        onClick={handleClearSelectedGalleryFiles}
                        className="admin-btn admin-btn-outline"
                        style={{ padding: "3px 10px", fontSize: 11 }}
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))",
                    gap: 12,
                    padding: 12,
                    background: "rgba(217, 70, 128, 0.04)",
                    borderRadius: 8,
                    border: "1px dashed rgba(217, 70, 128, 0.25)"
                  }}>
                    {selectedGalleryFiles.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          position: "relative",
                          borderRadius: 6,
                          overflow: "hidden",
                          border: "1px solid rgba(217, 70, 128, 0.25)",
                          background: "#fff0f5",
                          aspectRatio: "1",
                        }}
                      >
                        {item.type === "video" ? (
                          <video
                            src={item.previewUrl}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : (
                          <img
                            src={item.previewUrl}
                            alt={item.file.name}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        )}

                        {!uploading && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSelectedGalleryFile(idx)}
                            style={{
                              position: "absolute",
                              top: 4,
                              right: 4,
                              background: "rgba(0, 0, 0, 0.75)",
                              color: "#ff6b6b",
                              border: "none",
                              borderRadius: "50%",
                              width: 22,
                              height: 22,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 11,
                              fontWeight: "bold",
                            }}
                            title="Remove file"
                          >
                            ✕
                          </button>
                        )}

                        <div style={{
                          position: "absolute",
                          bottom: 0,
                          left: 0,
                          right: 0,
                          padding: "2px 4px",
                          background: "rgba(42, 24, 36, 0.8)",
                          fontSize: 10,
                          color: "#ffffff",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap"
                        }}>
                          {item.type === "video" ? "🎥 " : "📷 "}
                          {item.file.name}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Upload Progress Bar */}
              {uploadProgress && (
                <div style={{
                  margin: "16px 0",
                  padding: "14px 18px",
                  background: "#fdf2f7",
                  border: "1px solid rgba(217, 70, 128, 0.25)",
                  borderRadius: 8
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#2a1824", marginBottom: 6 }}>
                    <span>
                      Uploading {uploadProgress.current} of {uploadProgress.total}
                      {uploadProgress.currentFileName ? ` (${uploadProgress.currentFileName})` : ""}...
                    </span>
                    <strong style={{ color: "#d94680" }}>
                      {Math.round((uploadProgress.current / uploadProgress.total) * 100)}%
                    </strong>
                  </div>
                  <div style={{ height: 6, background: "rgba(217, 70, 128, 0.15)", borderRadius: 3, overflow: "hidden" }}>
                    <div style={{
                      height: "100%",
                      width: `${(uploadProgress.current / uploadProgress.total) * 100}%`,
                      background: "linear-gradient(90deg, #d94680, #c97b8a)",
                      transition: "width 0.3s ease"
                    }} />
                  </div>
                  <span style={{ fontSize: 11, color: "#6b5665", marginTop: 6, display: "block" }}>
                    Please wait while your files are uploaded and optimized.
                  </span>
                </div>
              )}

              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 14 }}>
                <label className="admin-home-toggle-label">
                  <input
                    type="checkbox"
                    checked={newGallery.show_on_home}
                    disabled={uploading}
                    onChange={(e) => setNewGallery({ ...newGallery, show_on_home: e.target.checked })}
                  />
                  <span>🏠 Show on Home Page</span>
                </label>
              </div>

              <button
                type="button"
                onClick={handleUploadAndAddBatchGallery}
                disabled={uploading || selectedGalleryFiles.length === 0}
                className="admin-btn admin-btn-primary"
                style={{
                  opacity: uploading || selectedGalleryFiles.length === 0 ? 0.6 : 1,
                  cursor: uploading || selectedGalleryFiles.length === 0 ? "not-allowed" : "pointer"
                }}
              >
                {uploading
                  ? `⏳ Uploading (${uploadProgress ? `${uploadProgress.current}/${uploadProgress.total}` : "..."})`
                  : selectedGalleryFiles.length > 0
                  ? `⬆ Upload & Add ${selectedGalleryFiles.length} Item${selectedGalleryFiles.length > 1 ? "s" : ""} to Gallery`
                  : "+ Select Photos / Videos to Upload"}
              </button>
            </div>

            <div className="admin-card">
              <div className="admin-card-header">
                <h3 className="admin-card-title">Gallery Collection ({gallery.length})</h3>
              </div>
              <div className="admin-grid-4">
                {gallery.map((g, idx) => (
                  <div key={g.id || idx} className="admin-gallery-card">
                    {g.type === "video" ? (
                      <video
                        src={g.image}
                        controls
                        style={{ width: "100%", display: "block", borderRadius: "6px 6px 0 0" }}
                      />
                    ) : (
                      <img src={g.image} alt={g.title} />
                    )}
                    <div className="admin-gallery-body">
                      <div>
                        <strong style={{ fontSize: 13, display: "block" }}>{g.title}</strong>
                        <span className="admin-tag">{g.category}</span>
                      </div>
                      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        <button
                          className={`admin-home-toggle ${g.show_on_home !== false ? "active" : ""}`}
                          title={g.show_on_home !== false ? "Shown on Home Page — click to hide" : "Hidden from Home Page — click to show"}
                          onClick={() => {
                            const updated = gallery.map((gi) =>
                              gi.id === g.id ? { ...gi, show_on_home: !(gi.show_on_home !== false) } : gi
                            );
                            handleSaveGallery(updated);
                          }}
                        >
                          🏠
                        </button>
                        <button onClick={() => handleDeleteGallery(g.id)} className="admin-btn admin-btn-danger" style={{ padding: "4px 8px", fontSize: 11 }}>
                          ✕
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 4: REVIEWS ── */}
        {activeTab === "reviews" && (
          <div>
            <div className="admin-card">
              <div className="admin-card-header">
                <h3 className="admin-card-title">Add Client Review</h3>
              </div>
              <div className="admin-grid-3">
                <div className="admin-form-group">
                  <label>Client Name</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. Pooja Dave"
                    value={newReview.name}
                    onChange={(e) => setNewReview({ ...newReview, name: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Role / Occasion</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. Bridal Client or Regular"
                    value={newReview.role}
                    onChange={(e) => setNewReview({ ...newReview, role: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Star Rating (1-5)</label>
                  <select
                    className="admin-select"
                    value={newReview.rating}
                    onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })}
                  >
                    <option value={5}>⭐⭐⭐⭐⭐ (5 Stars)</option>
                    <option value={4}>⭐⭐⭐⭐ (4 Stars)</option>
                  </select>
                </div>
              </div>
              <div className="admin-form-group">
                <label>Review Text</label>
                <textarea
                  className="admin-textarea"
                  placeholder="Client feedback and praise..."
                  value={newReview.text}
                  onChange={(e) => setNewReview({ ...newReview, text: e.target.value })}
                />
              </div>
              <button onClick={handleAddReview} className="admin-btn admin-btn-primary">
                + Add Review
              </button>
            </div>

            <div className="admin-card">
              <div className="admin-card-header">
                <h3 className="admin-card-title">Client Testimonials ({reviews.length})</h3>
              </div>
              {reviews.map((r, idx) => (
                <div key={r.id || idx} className="admin-item-row">
                  <div className="admin-item-info">
                    <h4>{r.name} <span style={{ fontSize: 12, color: "#d94680", fontWeight: 400 }}>• {r.role}</span></h4>
                    <p style={{ margin: "4px 0", color: "#2a1824", fontStyle: "italic" }}>&ldquo;{r.text}&rdquo;</p>
                    <span style={{ fontSize: 11, color: "#9c8493" }}>{"★".repeat(r.rating || 5)} {r.date}</span>
                  </div>
                  <button onClick={() => handleDeleteReview(r.id)} className="admin-btn admin-btn-danger" style={{ padding: "6px 12px" }}>
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── TAB 5: FOUNDER & SETTINGS ── */}
        {activeTab === "founder" && (
          <div>
            <div className="admin-card">
              <div className="admin-card-header">
                <h3 className="admin-card-title">Founder Profile</h3>
              </div>

              {/* Founder Image Upload with Crop */}
              <div className="founder-image-section">
                <div className="founder-image-preview">
                  <img
                    src={founder.image || "/img/hiral.png"}
                    alt={founder.name || "Founder"}
                  />
                </div>
                <div className="founder-image-actions">
                  <h4>Founder Photo</h4>
                  <p>
                    This image appears in the &ldquo;About&rdquo; section of the website.
                    Recommended: a clear portrait photo. You can crop the image after selecting it.
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    ref={founderFileRef}
                    style={{ display: "none" }}
                    onChange={handleFounderImagePick}
                  />
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={() => founderFileRef.current?.click()}
                      className="admin-btn admin-btn-primary"
                      style={{ padding: "8px 16px", fontSize: 12 }}
                    >
                      📸 Change Photo
                    </button>
                    {uploading && <span style={{ fontSize: 12, color: "#d94680", alignSelf: "center" }}>Uploading...</span>}
                  </div>
                </div>
              </div>

              <div className="admin-grid-2">
                <div className="admin-form-group">
                  <label>Founder Name</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={founder.name || ""}
                    onChange={(e) => setFounder({ ...founder, name: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Title</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={founder.title || ""}
                    onChange={(e) => setFounder({ ...founder, title: e.target.value })}
                  />
                </div>
              </div>
              <div className="admin-form-group">
                <label>Signature Quote</label>
                <input
                  type="text"
                  className="admin-input"
                  value={founder.quote || ""}
                  onChange={(e) => setFounder({ ...founder, quote: e.target.value })}
                />
              </div>
              <div className="admin-form-group">
                <label>Biography Paragraph 1</label>
                <textarea
                  className="admin-textarea"
                  value={founder.bioParagraph1 || ""}
                  onChange={(e) => setFounder({ ...founder, bioParagraph1: e.target.value })}
                />
              </div>
              <div className="admin-form-group">
                <label>Biography Paragraph 2</label>
                <textarea
                  className="admin-textarea"
                  value={founder.bioParagraph2 || ""}
                  onChange={(e) => setFounder({ ...founder, bioParagraph2: e.target.value })}
                />
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-card-header">
                <h3 className="admin-card-title">Salon Contact &amp; Booking Settings</h3>
              </div>
              <div className="admin-grid-2">
                <div className="admin-form-group">
                  <label>WhatsApp Number (without + symbol, e.g. 919876543210)</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={settings.whatsapp || ""}
                    onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Phone Display Number</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={settings.phone || ""}
                    onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="admin-grid-2">
                <div className="admin-form-group">
                  <label>Salon Operating Timings</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={settings.timings || ""}
                    onChange={(e) => setSettings({ ...settings, timings: e.target.value })}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Salon Address</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={settings.address || ""}
                    onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  />
                </div>
              </div>
              <button onClick={handleSaveFounderSettings} className="admin-btn admin-btn-primary">
                Save Founder Profile &amp; Settings
              </button>
            </div>
          </div>
        )}

      </main>

      {/* Toast Notification */}
      {toast && <div className="admin-toast">✨ {toast}</div>}

      {/* Image Crop Modal */}
      {cropModalOpen && (
        <ImageCropModal
          imageSrc={cropImageSrc}
          aspect={cropContext === "founder" ? 1 : undefined}
          circularCrop={cropContext === "founder"}
          title={cropContext === "founder" ? "Crop Founder Photo (Round Profile)" : "Crop Gallery Image"}
          onCancel={() => {
            setCropModalOpen(false);
            URL.revokeObjectURL(cropImageSrc);
          }}
          onCropDone={(blob, _previewUrl) => {
            setCropModalOpen(false);
            URL.revokeObjectURL(cropImageSrc);
            if (cropContext === "founder") {
              handleBlobUpload(blob, (url) => {
                setFounder((prev: any) => {
                  const updated = { ...prev, image: url };
                  // Also auto-save to DB right away
                  adminPost("/api/admin/founder", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ founder: updated, settings }),
                  });
                  return updated;
                });
              });
            }
          }}
        />
      )}
    </div>
  );
}
