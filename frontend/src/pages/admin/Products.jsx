import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom"; // Added for error handling
import "./Products.css";

const API_URL = "http://localhost:5000/api";

function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const navigate = useNavigate(); // Initialize navigate

  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    category: "clothing",
    stock: "",
    images: [],
  });

  // Correct token key from Login.jsx
  const getToken = () => localStorage.getItem("jwt_token");

  // Load products
  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError("");

      const token = getToken();
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const response = await fetch(`${API_URL}/admin/products`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      // Handle 403 Unauthorized specifically
      if (response.status === 403) {
        navigate('/unauthorized');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Unable to load products");
      }

      setProducts(data.products || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Handle form input
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Add product
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const token = getToken();
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const response = await fetch(`${API_URL}/admin/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      if (response.status === 403) {
        navigate('/unauthorized');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Product could not be added");
      }

      alert("Product added successfully!");

      setForm({
        title: "",
        description: "",
        price: "",
        category: "clothing",
        stock: "",
        images: [],
      });

      setShowForm(false);
      fetchProducts();
    } catch (err) {
      alert(err.message);
    }
  };

  // Delete product
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      const token = getToken();
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const response = await fetch(`${API_URL}/admin/products/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 403) {
        navigate('/unauthorized');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Delete failed");
      }

      alert("Product deleted successfully!");
      fetchProducts();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="products-page">
      <div className="products-header">
        <div>
          <h1>Product Management</h1>
          <p>Manage your African Collection products.</p>
        </div>
        <button onClick={() => setShowForm(!showForm)}>
          + Add Product
        </button>
      </div>

      {showForm && (
        <form className="product-form" onSubmit={handleSubmit}>
          <h2>Add New Product</h2>
          <input name="title" placeholder="Product name" value={form.title} onChange={handleChange} required />
          <textarea name="description" placeholder="Product description" value={form.description} onChange={handleChange} />
          <input name="price" type="number" min="0" step="0.01" placeholder="Price in KES" value={form.price} onChange={handleChange} required />
          <select name="category" value={form.category} onChange={handleChange}>
            <option value="clothing">Clothing</option>
            <option value="shoes">Shoes</option>
            <option value="accessories">Accessories</option>
          </select>
          <input name="stock" type="number" min="0" placeholder="Available stock" value={form.stock} onChange={handleChange} />
          <input name="images" placeholder="Product image URL (optional)" value={form.images[0] || ""} onChange={(e) => setForm({ ...form, images: e.target.value ? [e.target.value] : [] })} />
          <button type="submit">Save Product</button>
          <button type="button" onClick={() => setShowForm(false)}>Cancel</button>
        </form>
      )}

      {error && <p className="product-error">{error}</p>}

      {loading ? (
        <p>Loading products...</p>
      ) : products.length === 0 ? (
        <p>No products found. Add your first product.</p>
      ) : (
        <div className="products-table-wrap">
          <table className="products-table">
            <thead>
              <tr>
                <th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product._id}>
                  <td>{product.title}</td>
                  <td>{product.category}</td>
                  <td>KES {product.price}</td>
                  <td>{product.stock}</td>
                  <td>{product.status}</td>
                  <td><button onClick={() => handleDelete(product._id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Products;