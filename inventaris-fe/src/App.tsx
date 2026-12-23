
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "./api";
import { AuthPage } from "./AuthPage";
import { clearSession, getSavedUser, getToken, saveSession } from "./auth";
import type { AuthSession, AuthUser } from "./auth";
import type { Category, Product, ProductInput } from "./types";
import "./App.css";

const emptyForm: ProductInput = {
  name: "",
  sku: "",
  description: "",
  price: 0,
  stock: 0,
  minStock: 5,
  categoryId: "",
};

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function toMessage(e: unknown) {
  return e instanceof Error ? e.message : "Terjadi kesalahan";
}

interface DashboardProps {
  user: AuthUser;
  onLogout: () => void;
}

function InventoryDashboard({ user, onLogout }: DashboardProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [form, setForm] = useState<ProductInput>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [error, setError] = useState("");

  const [aiDescription, setAiDescription] = useState("");
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiNotice, setAiNotice] = useState("");

  async function loadCategories() {
    setCategories(await api.getCategories());
  }

  async function loadProducts() {
    setProducts(
      await api.getProducts({
        search,
        categoryId: filterCategory,
        lowStock: lowOnly,
      }),
    );
  }

  useEffect(() => {
    api
      .getCategories()
      .then(setCategories)
      .catch((e) => setError(toMessage(e)));
  }, []);

  useEffect(() => {
    api
      .getProducts({ search, categoryId: filterCategory, lowStock: lowOnly })
      .then(setProducts)
      .catch((e) => setError(toMessage(e)));
  }, [search, filterCategory, lowOnly]);

  async function handleGenerateWithAI() {
    const description = aiDescription.trim();

    if (!description) {
      setError("Masukkan deskripsi produk terlebih dahulu.");
      return;
    }

    setError("");
    setAiNotice("");
    setIsGeneratingAI(true);

    try {
      const parsed = await api.parseProduct(description);

      const matchedCategory = categories.find(
        (category) =>
          category.name.trim().toLocaleLowerCase("id-ID") ===
          parsed.categoryName.trim().toLocaleLowerCase("id-ID"),
      );

      setForm({
        name: parsed.name,
        sku: parsed.sku,
        description: parsed.description,
        price: parsed.price,
        stock: parsed.stock,
        minStock: parsed.minStock,
        categoryId: matchedCategory?.id ?? "",
      });

      setEditingId(null);

      if (matchedCategory) {
        setAiNotice(
          "Data produk berhasil dibuat. Periksa kembali setiap kolom sebelum menyimpannya.",
        );
      } else if (parsed.categoryName) {
        setAiNotice(
          `Data produk berhasil dibuat, tetapi kategori "${parsed.categoryName}" belum tersedia atau belum cocok. Silakan pilih kategori secara manual.`,
        );
      } else {
        setAiNotice(
          "Data produk berhasil dibuat. Silakan pilih kategori secara manual.",
        );
      }
    } catch (err) {
      setError(toMessage(err));
    } finally {
      setIsGeneratingAI(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    try {
      if (editingId) await api.updateProduct(editingId, form);
      else await api.createProduct(form);

      setForm(emptyForm);
      setEditingId(null);
      setAiDescription("");
      setAiNotice("");

      await Promise.all([loadProducts(), loadCategories()]);
    } catch (err) {
      setError(toMessage(err));
    }
  }

  function startEdit(p: Product) {
    setEditingId(p.id);
    setAiNotice("");
    setForm({
      name: p.name,
      sku: p.sku,
      description: p.description ?? "",
      price: p.price,
      stock: p.stock,
      minStock: p.minStock,
      categoryId: p.categoryId,
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleDeleteProduct(p: Product) {
    if (!confirm(`Hapus produk "${p.name}"?`)) return;

    setError("");

    try {
      await api.deleteProduct(p.id);
      await Promise.all([loadProducts(), loadCategories()]);
    } catch (err) {
      setError(toMessage(err));
    }
  }

  async function handleAddCategory(e: FormEvent) {
    e.preventDefault();
    if (!newCategory.trim()) return;

    setError("");

    try {
      await api.createCategory(newCategory.trim());
      setNewCategory("");
      await loadCategories();
    } catch (err) {
      setError(toMessage(err));
    }
  }

  async function handleDeleteCategory(c: Category) {
    if (!confirm(`Hapus kategori "${c.name}"?`)) return;

    setError("");

    try {
      await api.deleteCategory(c.id);

      if (filterCategory === c.id) {
        setFilterCategory("");
      }

      if (form.categoryId === c.id) {
        setForm({ ...form, categoryId: "" });
      }

      await loadCategories();
    } catch (err) {
      setError(toMessage(err));
    }
  }

  return (
    <div className="container">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "16px",
        }}
      >
        <h1 style={{ margin: 0 }}>Inventaris Toko</h1>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span>{user.email}</span>
          <button type="button" className="secondary" onClick={onLogout}>
            Keluar
          </button>
        </div>
      </div>

      {error && (
        <div className="error">
          {error}
          <button type="button" onClick={() => setError("")}>
            ×
          </button>
        </div>
      )}

      <section className="card">
        <h2>Kategori</h2>

        <form className="row" onSubmit={handleAddCategory}>
          <input
            placeholder="Nama kategori baru"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
          />

          <button type="submit">Tambah</button>
        </form>

        <div className="chips">
          {categories.map((c) => (
            <span className="chip" key={c.id}>
              {c.name} ({c._count?.products ?? 0})

              <button
                type="button"
                title="Hapus kategori"
                onClick={() => handleDeleteCategory(c)}
              >
                ×
              </button>
            </span>
          ))}

          {categories.length === 0 && <em>Belum ada kategori.</em>}
        </div>
      </section>

      <section className="card">
        <h2>{editingId ? "Edit Produk" : "Tambah Produk"}</h2>

        {!editingId && (
          <div className="ai-composer">
            <h3>Buat Data Produk dengan AI</h3>

            <p>
              Tuliskan deskripsi produk menggunakan bahasa sehari-hari.
              AI akan membantu mengisi formulir produk secara otomatis.
            </p>

            <label className="ai-prompt-label">
              Deskripsi produk
              <textarea
                className="ai-prompt"
                rows={4}
                placeholder="Contoh: Tambahkan mouse wireless Logitech M170 warna hitam, harga 125000 rupiah, stok awal 20 unit, dan batas minimum stok 5 unit."
                value={aiDescription}
                onChange={(e) => setAiDescription(e.target.value)}
                disabled={isGeneratingAI}
              />
            </label>

            <div className="row ai-actions">
              <button
                type="button"
                onClick={handleGenerateWithAI}
                disabled={isGeneratingAI || !aiDescription.trim()}
              >
                {isGeneratingAI ? "Sedang memproses..." : "Buat dengan AI"}
              </button>
            </div>

            {aiNotice && (
              <div className="ai-notice" role="status">
                {aiNotice}
              </div>
            )}
          </div>
        )}

        <form className="grid" onSubmit={handleSubmit}>
          <label>
            Nama
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>

          <label>
            SKU
            <input
              required
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
            />
          </label>

          <label>
            Kategori
            <select
              required
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              <option value="">Pilih kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Harga (Rp)
            <input
              type="number"
              min={0}
              value={form.price}
              onChange={(e) =>
                setForm({ ...form, price: Number(e.target.value) })
              }
            />
          </label>

          <label>
            Stok
            <input
              type="number"
              min={0}
              value={form.stock}
              onChange={(e) =>
                setForm({ ...form, stock: Number(e.target.value) })
              }
            />
          </label>

          <label>
            Batas stok menipis
            <input
              type="number"
              min={0}
              value={form.minStock}
              onChange={(e) =>
                setForm({ ...form, minStock: Number(e.target.value) })
              }
            />
          </label>

          <label className="full">
            Deskripsi
            <input
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </label>

          <div className="full row">
            <button type="submit">
              {editingId ? "Simpan Perubahan" : "Tambah Produk"}
            </button>

            {editingId && (
              <button
                type="button"
                className="secondary"
                onClick={cancelEdit}
              >
                Batal
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Daftar Produk</h2>

        <div className="row filters">
          <input
            placeholder="Cari nama produk..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="">Semua kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <label className="check">
            <input
              type="checkbox"
              checked={lowOnly}
              onChange={(e) => setLowOnly(e.target.checked)}
            />
            Stok menipis saja
          </label>
        </div>

        <table>
          <thead>
            <tr>
              <th>Nama</th>
              <th>SKU</th>
              <th>Kategori</th>
              <th>Harga</th>
              <th>Stok</th>
              <th></th>
            </tr>
          </thead>

          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{p.sku}</td>
                <td>{p.category.name}</td>
                <td>{rupiah.format(p.price)}</td>
                <td>
                  {p.stock}
                  {p.stock <= p.minStock && (
                    <span className="badge">Menipis</span>
                  )}
                </td>
                <td className="actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => startEdit(p)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="danger"
                    onClick={() => handleDeleteProduct(p)}
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            ))}

            {products.length === 0 && (
              <tr>
                <td colSpan={6}>
                  <em>Tidak ada produk.</em>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function App() {
  const [user, setUser] = useState<AuthUser | null>(() =>
    getToken() ? getSavedUser() : null,
  );

  const [authNotice, setAuthNotice] = useState("");

  useEffect(() => {
    function handleUnauthorized() {
      setAuthNotice("Sesi berakhir, silakan login kembali.");
      setUser(null);
    }

    window.addEventListener("auth:unauthorized", handleUnauthorized);

    return () =>
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
  }, []);

  function handleAuthenticated(session: AuthSession) {
    saveSession(session);
    setAuthNotice("");
    setUser(session.user);
  }

  function handleLogout() {
    clearSession();
    setAuthNotice("");
    setUser(null);
  }

  if (!user) {
    return (
      <AuthPage
        onAuthenticated={handleAuthenticated}
        notice={authNotice}
        onClearNotice={() => setAuthNotice("")}
      />
    );
  }

  return <InventoryDashboard user={user} onLogout={handleLogout} />;
}

export default App;
