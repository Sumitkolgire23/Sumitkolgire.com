"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import { Folder, Plus, Trash2, ExternalLink, Loader2, Layers, X, Search } from "lucide-react";

// Types corresponding to db structure
interface CollectionItem {
  id: string;
  collectionId: string;
  itemType: string;
  itemSlug: string;
  createdAt: string;
}

interface Collection {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  items: CollectionItem[];
}

interface LabEntry {
  id: string;
  type: string;
  title: string;
  created_at: string;
}

export function CollectionsView() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [entries, setEntries] = useState<LabEntry[]>([]);
  
  // UI states
  const [loading, setLoading] = useState(true);
  const [loadingEntries, setLoadingEntries] = useState(true);
  const [selectedColId, setSelectedColId] = useState<string | null>(null);
  
  // Form states - Create Collection
  const [newColName, setNewColName] = useState("");
  const [newColDesc, setNewColDesc] = useState("");
  const [creatingCol, setCreatingCol] = useState(false);
  
  // Form states - Add Item
  const [addItemType, setAddItemType] = useState("idea");
  const [selectedEntryId, setSelectedEntryId] = useState("");
  const [customSlug, setCustomSlug] = useState("");
  const [useManualInput, setUseManualInput] = useState(false);
  const [addingItem, setAddingItem] = useState(false);
  const [itemSearchQuery, setItemSearchQuery] = useState("");

  const [toastMsg, setToastMsg] = useState("");
  const [toastType, setToastType] = useState<"success" | "error" | "info">("info");
  const [showToast, setShowToast] = useState(false);

  const triggerToast = (msg: string, type: "success" | "error" | "info" = "success") => {
    setToastMsg(msg);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const errMsg = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      try {
        const res = await fetch("/api/lab/collections");
        if (!res.ok) throw new Error("Failed to fetch collections");
        const data = await res.json();
        if (!cancelled) {
          setCollections(data || []);
          if (data && data.length > 0) {
            setSelectedColId((prev) => prev ?? data[0].id);
          }
        }
      } catch (err: unknown) {
        console.error(err);
        if (!cancelled) {
          triggerToast(errMsg(err, "Error loading collections"), "error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }

      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("lab_entries")
          .select("id, type, title, created_at")
          .is("deleted_at", null)
          .order("created_at", { ascending: false });

        if (error) throw error;
        if (!cancelled) setEntries(data || []);
      } catch (err: unknown) {
        console.error("Error fetching lab entries:", err);
        if (!cancelled) {
          triggerToast("Could not fetch library items for selection", "error");
        }
      } finally {
        if (!cancelled) setLoadingEntries(false);
      }
    }

    void loadInitialData();
    return () => {
      cancelled = true;
    };
  }, []);

  // Create new collection
  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;

    setCreatingCol(true);
    try {
      const res = await fetch("/api/lab/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newColName.trim(),
          description: newColDesc.trim(),
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to create collection");
      }

      const created = await res.json();
      setCollections((prev) => [...prev, { ...created, items: [] }]);
      setSelectedColId(created.id);
      setNewColName("");
      setNewColDesc("");
      triggerToast(`Collection "${created.name}" created!`, "success");
    } catch (err: unknown) {
      console.error(err);
      triggerToast(errMsg(err, "Error creating collection"), "error");
    } finally {
      setCreatingCol(false);
    }
  };

  // Delete collection
  const handleDeleteCollection = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this collection? This will not delete the items themselves.")) return;

    try {
      const res = await fetch(`/api/lab/collections?id=${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to delete collection");
      }

      setCollections((prev) => prev.filter((col) => col.id !== id));
      if (selectedColId === id) {
        const remaining = collections.filter((col) => col.id !== id);
        setSelectedColId(remaining.length > 0 ? remaining[0].id : null);
      }
      triggerToast("Collection deleted", "success");
    } catch (err: unknown) {
      console.error(err);
      triggerToast(errMsg(err, "Error deleting collection"), "error");
    }
  };

  // Add item to collection
  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedColId) return;

    let itemSlug = "";
    let itemType = addItemType;

    if (useManualInput) {
      if (!customSlug.trim()) {
        triggerToast("Please enter a slug/ID", "error");
        return;
      }
      itemSlug = customSlug.trim();
    } else {
      if (!selectedEntryId) {
        triggerToast("Please select an entry", "error");
        return;
      }
      itemSlug = selectedEntryId;
      const foundEntry = entries.find((e) => e.id === selectedEntryId);
      if (foundEntry) {
        itemType = foundEntry.type;
      }
    }

    setAddingItem(true);
    try {
      const res = await fetch("/api/lab/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collectionId: selectedColId,
          itemType,
          itemSlug,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to add item to collection");
      }

      const added = await res.json();
      
      // Update local state
      setCollections((prev) =>
        prev.map((col) => {
          if (col.id === selectedColId) {
            return {
              ...col,
              items: [...col.items, added],
            };
          }
          return col;
        })
      );

      setSelectedEntryId("");
      setCustomSlug("");
      triggerToast("Item added to collection!", "success");
    } catch (err: unknown) {
      console.error(err);
      triggerToast(errMsg(err, "Item is already in this collection"), "error");
    } finally {
      setAddingItem(false);
    }
  };

  // Remove item from collection
  const handleRemoveItem = async (itemId: string) => {
    try {
      const res = await fetch(`/api/lab/collections?itemId=${itemId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to remove item");
      }

      setCollections((prev) =>
        prev.map((col) => {
          if (col.id === selectedColId) {
            return {
              ...col,
              items: col.items.filter((item) => item.id !== itemId),
            };
          }
          return col;
        })
      );
      triggerToast("Item removed from collection", "success");
    } catch (err: unknown) {
      console.error(err);
      triggerToast(errMsg(err, "Error removing item"), "error");
    }
  };

  // Helper: Get section name for URL matching
  const getSectionFromType = (type: string): string => {
    switch (type) {
      case "log":
      case "reflection":
      case "experiment":
      case "breakthrough":
        return "diary";
      case "research":
        return "research";
      case "idea":
        return "ideas";
      case "reference":
        return "reading";
      default:
        return type;
    }
  };

  // Helper: Resolve entry details for items
  const resolveEntryDetails = (itemSlug: string) => {
    const entry = entries.find((e) => e.id === itemSlug);
    if (entry) {
      return {
        title: entry.title || "Untitled Entry",
        type: entry.type,
        exists: true,
      };
    }
    return {
      title: itemSlug,
      type: null,
      exists: false,
    };
  };

  const selectedCol = collections.find((col) => col.id === selectedColId);

  // Filtered entries for selection
  const filteredEntries = entries.filter((e) => {
    // Basic search filtering
    if (itemSearchQuery) {
      const query = itemSearchQuery.toLowerCase();
      const matchTitle = (e.title || "").toLowerCase().includes(query);
      const matchType = (e.type || "").toLowerCase().includes(query);
      if (!matchTitle && !matchType) return false;
    }
    return true;
  });

  return (
    <div className="collections-layout">
      {/* Dynamic CSS scoped via raw insertion */}
      <style dangerouslySetInnerHTML={{ __html: `
        .collections-layout {
          display: grid;
          grid-template-columns: 300px 1fr;
          gap: 24px;
          min-height: calc(100vh - 48px);
          background: var(--bg);
          color: var(--text2);
          font-family: var(--sans);
          padding: 24px;
        }
        @media (max-width: 900px) {
          .collections-layout {
            grid-template-columns: 1fr;
          }
        }
        .collections-sidebar {
          display: flex;
          flex-direction: column;
          gap: 20px;
          border-right: 1px solid var(--border);
          padding-right: 20px;
        }
        @media (max-width: 900px) {
          .collections-sidebar {
            border-right: none;
            padding-right: 0;
            border-bottom: 1px solid var(--border);
            padding-bottom: 24px;
          }
        }
        .collections-content {
          display: flex;
          flex-direction: column;
          gap: 24px;
          min-width: 0;
        }
        .sidebar-title-row {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          border-bottom: 1px solid var(--border);
          padding-bottom: 10px;
        }
        .sidebar-title {
          font-family: var(--serif);
          font-size: 1.8rem;
          font-style: italic;
          color: var(--text);
        }
        .sidebar-subtitle {
          font-family: var(--mono);
          font-size: 9px;
          color: var(--text3);
          letter-spacing: .08em;
          text-transform: uppercase;
        }
        .create-card {
          background: var(--bg2);
          border: 1px solid var(--border);
          border-radius: 4px;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .create-card h3 {
          font-family: var(--mono);
          font-size: 10px;
          letter-spacing: .08em;
          text-transform: uppercase;
          color: var(--text2);
          margin-bottom: 4px;
        }
        .input-field {
          width: 100%;
          background: var(--bg3);
          border: 1px solid var(--border);
          color: var(--text);
          font-family: var(--sans);
          font-size: 12.5px;
          padding: 8px 12px;
          border-radius: 4px;
          outline: none;
          transition: border-color .15s;
        }
        .input-field:focus {
          border-color: var(--border2);
        }
        .textarea-field {
          width: 100%;
          background: var(--bg3);
          border: 1px solid var(--border);
          color: var(--text);
          font-family: var(--sans);
          font-size: 12.5px;
          padding: 8px 12px;
          border-radius: 4px;
          outline: none;
          resize: none;
          height: 60px;
          transition: border-color .15s;
        }
        .textarea-field:focus {
          border-color: var(--border2);
        }
        .collections-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
          max-height: 400px;
          overflow-y: auto;
          scrollbar-width: thin;
        }
        .collection-card {
          background: var(--bg2);
          border: 1px solid var(--border);
          border-radius: 4px;
          padding: 12px;
          cursor: pointer;
          transition: all .2s;
          text-align: left;
          width: 100%;
        }
        .collection-card:hover {
          border-color: var(--border2);
          transform: translateY(-1px);
        }
        .collection-card.active {
          border-color: var(--gold);
          background: var(--gold2);
        }
        .collection-name {
          font-size: 13.5px;
          color: var(--text);
          font-weight: 500;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .collection-count {
          font-family: var(--mono);
          font-size: 9px;
          color: var(--text3);
          background: var(--bg4);
          border: 1px solid var(--border);
          padding: 1px 5px;
          border-radius: 2px;
        }
        .collection-desc {
          font-size: 11.5px;
          color: var(--text3);
          margin-top: 4px;
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .detail-header {
          border-bottom: 1px solid var(--border);
          padding-bottom: 16px;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 16px;
        }
        .detail-title {
          font-family: var(--serif);
          font-size: 2.2rem;
          font-style: italic;
          color: var(--text);
          line-height: 1.1;
        }
        .detail-desc {
          font-size: 13.5px;
          color: var(--text3);
          margin-top: 6px;
          line-height: 1.5;
          font-style: italic;
        }
        .delete-btn {
          font-family: var(--mono);
          font-size: 10px;
          color: var(--text3);
          border: 1px solid var(--border);
          background: transparent;
          padding: 6px 12px;
          border-radius: 4px;
          cursor: pointer;
          transition: all .15s;
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }
        .delete-btn:hover {
          border-color: var(--seal);
          color: var(--seal);
          background: var(--seal2);
        }
        .content-section {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .section-title {
          font-family: var(--mono);
          font-size: 10px;
          color: var(--text3);
          letter-spacing: .12em;
          text-transform: uppercase;
          border-bottom: 1px solid var(--border);
          padding-bottom: 6px;
          margin-bottom: 4px;
        }
        .add-item-card {
          background: var(--bg2);
          border: 1px solid var(--border);
          border-radius: 4px;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .add-item-card h3 {
          font-family: var(--mono);
          font-size: 10px;
          letter-spacing: .08em;
          text-transform: uppercase;
          color: var(--text2);
        }
        .form-row {
          display: grid;
          grid-template-columns: 1fr;
          gap: 12px;
        }
        .select-field {
          width: 100%;
          background: var(--bg3);
          border: 1px solid var(--border);
          color: var(--text);
          font-family: var(--sans);
          font-size: 12.5px;
          padding: 8px 12px;
          border-radius: 4px;
          outline: none;
          cursor: pointer;
        }
        .items-grid {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .item-row {
          background: var(--bg2);
          border: 1px solid var(--border);
          border-radius: 4px;
          padding: 10px 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          transition: all .15s;
        }
        .item-row:hover {
          border-color: var(--border2);
        }
        .item-details {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
          flex: 1;
        }
        .item-badge {
          font-family: var(--mono);
          font-size: 8.5px;
          padding: 2.5px 7px;
          border-radius: 100px;
          text-transform: uppercase;
          letter-spacing: .06em;
          border: 1px solid;
          flex-shrink: 0;
        }
        .item-title-link {
          font-size: 13.5px;
          color: var(--text2);
          text-decoration: none;
          font-weight: 500;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .item-title-link:hover {
          color: var(--text);
          text-decoration: underline;
        }
        .item-title-static {
          font-size: 13.5px;
          color: var(--text2);
          font-weight: 500;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .item-remove-btn {
          font-family: var(--mono);
          font-size: 9.5px;
          color: var(--text3);
          background: transparent;
          border: none;
          cursor: pointer;
          transition: color .15s;
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .item-remove-btn:hover {
          color: var(--seal);
        }
        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 240px;
          border: 1px dashed var(--border);
          border-radius: 4px;
          color: var(--text3);
          font-family: var(--mono);
          font-size: 10.5px;
          text-align: center;
          gap: 12px;
          padding: 24px;
          background: var(--bg2);
        }
        .badge-article { color: var(--seal); border-color: rgba(196,30,58,.25); background: var(--seal2); }
        .badge-perspective { color: var(--gold); border-color: rgba(200,169,110,.25); background: var(--gold2); }
        .badge-project { color: var(--sky); border-color: rgba(74,158,255,.25); background: var(--sky2); }
        .badge-diary { color: #a09d98; border-color: rgba(160,157,152,.25); background: rgba(160,157,152,.08); }
        .badge-log { color: #a09d98; border-color: rgba(160,157,152,.25); background: rgba(160,157,152,.08); }
        .badge-reflection { color: var(--sky); border-color: rgba(74,158,255,.25); background: var(--sky2); }
        .badge-experiment { color: var(--amber); border-color: rgba(232,146,74,.25); background: var(--amber2); }
        .badge-breakthrough { color: var(--seal); border-color: rgba(196,30,58,.25); background: var(--seal2); }
        .badge-research { color: var(--gold); border-color: rgba(200,169,110,.25); background: var(--gold2); }
        .badge-idea { color: var(--gold); border-color: rgba(200,169,110,.25); background: var(--gold2); }
        .badge-reference { color: var(--moss); border-color: rgba(61,139,58,.25); background: var(--moss2); }

        .custom-toast {
          position: fixed;
          bottom: 20px;
          right: 20px;
          background: var(--bg3);
          border: 1px solid var(--border2);
          color: var(--text);
          font-family: var(--mono);
          font-size: 11px;
          padding: 10px 16px;
          border-radius: 6px;
          z-index: 10000;
          display: flex;
          align-items: center;
          gap: 8px;
          transition: all .3s ease;
          opacity: 0;
          transform: translateY(20px);
          pointer-events: none;
        }
        .custom-toast.show {
          opacity: 1;
          transform: translateY(0);
        }
        .toast-dot-green { width: 6px; height: 6px; border-radius: 50%; background: var(--moss); }
        .toast-dot-red { width: 6px; height: 6px; border-radius: 50%; background: var(--seal); }
        .toast-dot-blue { width: 6px; height: 6px; border-radius: 50%; background: var(--sky); }
      ` }} />

      {/* LEFT SIDEBAR: List collections + Create new collection */}
      <div className="collections-sidebar">
        <div className="sidebar-title-row">
          <div>
            <h2 className="sidebar-title">Collections</h2>
            <div className="sidebar-subtitle">{collections.length} groups created</div>
          </div>
        </div>

        {/* Create collection form */}
        <form onSubmit={handleCreateCollection} className="create-card">
          <h3>+ New Collection</h3>
          <input
            type="text"
            className="input-field"
            placeholder="Collection name..."
            value={newColName}
            onChange={(e) => setNewColName(e.target.value)}
            required
            disabled={creatingCol}
          />
          <textarea
            className="textarea-field"
            placeholder="Description (optional)..."
            value={newColDesc}
            onChange={(e) => setNewColDesc(e.target.value)}
            disabled={creatingCol}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={creatingCol || !newColName.trim()}
            style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", fontFamily: "var(--mono)", fontSize: "10px" }}
          >
            {creatingCol ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
            Create Collection
          </button>
        </form>

        <div className="section-title">All Collections</div>

        {/* Collections List */}
        <div className="collections-list">
          {loading ? (
            <div style={{ padding: "12px", textAlign: "center", fontSize: "11px", color: "var(--text3)", fontFamily: "var(--mono)" }}>
              Loading...
            </div>
          ) : collections.length === 0 ? (
            <div style={{ padding: "12px", textAlign: "center", fontSize: "11px", color: "var(--text3)", fontFamily: "var(--mono)" }}>
              No collections yet
            </div>
          ) : (
            collections.map((col) => (
              <button
                key={col.id}
                type="button"
                className={`collection-card ${selectedColId === col.id ? "active" : ""}`}
                onClick={() => setSelectedColId(col.id)}
              >
                <div className="collection-name">
                  <span>{col.name}</span>
                  <span className="collection-count">
                    {col.items?.length || 0}
                  </span>
                </div>
                {col.description && (
                  <div className="collection-desc">{col.description}</div>
                )}
              </button>
            ))
          )}
        </div>
      </div>

      {/* RIGHT VIEW: Selected collection details & add items */}
      <div className="collections-content">
        {selectedCol ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }} className="fade-in">
            {/* Header info */}
            <div className="detail-header">
              <div style={{ minWidth: 0 }}>
                <h1 className="detail-title">{selectedCol.name}</h1>
                <p className="detail-desc">{selectedCol.description || "No description provided."}</p>
              </div>
              <button
                type="button"
                className="delete-btn"
                onClick={() => handleDeleteCollection(selectedCol.id)}
              >
                <Trash2 size={12} />
                Delete Collection
              </button>
            </div>

            {/* Add Item form */}
            <div className="content-section">
              <div className="section-title">Add Item to Collection</div>
              <form onSubmit={handleAddItem} className="add-item-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                  <h3>Select Entry or Input Custom</h3>
                  <button
                    type="button"
                    style={{ background: "none", border: "none", color: "var(--sky)", fontSize: "10.5px", fontFamily: "var(--mono)", cursor: "pointer" }}
                    onClick={() => setUseManualInput(!useManualInput)}
                  >
                    {useManualInput ? "← Select from Library" : "✎ Enter manually"}
                  </button>
                </div>

                {useManualInput ? (
                  // Custom input format
                  <div className="form-row">
                    <div style={{ display: "flex", gap: "8px", flexDirection: "column" }}>
                      <label style={{ fontFamily: "var(--mono)", fontSize: "9px", color: "var(--text3)" }}>ITEM TYPE</label>
                      <select
                        className="select-field"
                        value={addItemType}
                        onChange={(e) => setAddItemType(e.target.value)}
                      >
                        <option value="article">Article</option>
                        <option value="perspective">Perspective</option>
                        <option value="project">Project</option>
                        <option value="diary">Diary Entry</option>
                        <option value="research">Research Note</option>
                        <option value="idea">Idea Spark</option>
                        <option value="reference">Reading/Reference</option>
                      </select>
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexDirection: "column" }}>
                      <label style={{ fontFamily: "var(--mono)", fontSize: "9px", color: "var(--text3)" }}>ITEM SLUG OR ID</label>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="e.g. multi-agent-systems or UUID"
                        value={customSlug}
                        onChange={(e) => setCustomSlug(e.target.value)}
                        required={useManualInput}
                      />
                    </div>
                  </div>
                ) : (
                  // Dropdown selection from Supabase lab entries
                  <div className="form-row">
                    <div style={{ display: "flex", gap: "8px", flexDirection: "column" }}>
                      <label style={{ fontFamily: "var(--mono)", fontSize: "9px", color: "var(--text3)", display: "flex", justifyContent: "space-between" }}>
                        <span>SEARCH & SELECT FROM LIBRARY</span>
                        {loadingEntries && <span className="animate-pulse">Loading...</span>}
                      </label>
                      
                      {/* Interactive Searchable Dropdown */}
                      <div style={{ position: "relative", width: "100%" }}>
                        <div style={{ display: "flex", alignItems: "center", position: "relative" }}>
                          <Search size={14} style={{ position: "absolute", left: "10px", color: "var(--text3)" }} />
                          <input
                            type="text"
                            className="input-field"
                            style={{ paddingLeft: "32px", paddingRight: "30px" }}
                            placeholder="Type to filter entries..."
                            value={itemSearchQuery}
                            onChange={(e) => setItemSearchQuery(e.target.value)}
                          />
                          {itemSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setItemSearchQuery("")}
                              style={{ position: "absolute", right: "10px", background: "none", border: "none", color: "var(--text3)", cursor: "pointer", display: "flex", alignItems: "center" }}
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                        
                        <select
                          className="select-field"
                          style={{ marginTop: "6px" }}
                          value={selectedEntryId}
                          onChange={(e) => {
                            setSelectedEntryId(e.target.value);
                            // Set custom search query to matched item's title
                            const entry = entries.find((en) => en.id === e.target.value);
                            if (entry) setItemSearchQuery(entry.title || "Untitled");
                          }}
                          size={5} // Shows list format
                        >
                          <option value="">-- Choose library entry --</option>
                          {filteredEntries.map((e) => (
                            <option key={e.id} value={e.id}>
                              [{e.type.toUpperCase()}] {e.title || "Untitled"} ({new Date(e.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={addingItem || (!useManualInput && !selectedEntryId) || (useManualInput && !customSlug.trim())}
                  style={{ alignSelf: "flex-end", display: "flex", alignItems: "center", gap: "6px", fontFamily: "var(--mono)", fontSize: "10px", padding: "8px 18px" }}
                >
                  {addingItem ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
                  Add to Collection
                </button>
              </form>
            </div>

            {/* List of items in selected collection */}
            <div className="content-section">
              <div className="section-title">Collection Items ({selectedCol.items?.length || 0})</div>
              <div className="items-grid">
                {selectedCol.items && selectedCol.items.length > 0 ? (
                  selectedCol.items.map((item) => {
                    const details = resolveEntryDetails(item.itemSlug);
                    const finalType = item.itemType || details.type || "item";
                    const sectionName = getSectionFromType(finalType);
                    
                    return (
                      <div key={item.id} className="item-row">
                        <div className="item-details">
                          <span className={`item-badge badge-${finalType}`}>
                            {finalType}
                          </span>
                          {details.exists ? (
                            <Link
                              href={`/lab/${sectionName}/${item.itemSlug}`}
                              className="item-title-link"
                            >
                              {details.title}
                              <ExternalLink size={11} style={{ opacity: 0.5 }} />
                            </Link>
                          ) : (
                            <span className="item-title-static">
                              {item.itemSlug}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          className="item-remove-btn"
                          onClick={() => handleRemoveItem(item.id)}
                        >
                          <X size={12} />
                          Remove
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <div className="empty-state">
                    <Layers size={20} style={{ opacity: 0.3 }} />
                    <span>No items in this collection yet. Add references or diary logs above.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="empty-state" style={{ minHeight: "400px" }}>
            <Folder size={32} style={{ opacity: 0.2 }} />
            <span>Select a collection from the sidebar or create a new one to begin.</span>
          </div>
        )}
      </div>

      {/* Custom Toast Alert */}
      <div className={`custom-toast ${showToast ? "show" : ""}`}>
        {toastType === "success" && <div className="toast-dot-green" />}
        {toastType === "error" && <div className="toast-dot-red" />}
        {toastType === "info" && <div className="toast-dot-blue" />}
        <span>{toastMsg}</span>
      </div>
    </div>
  );
}
