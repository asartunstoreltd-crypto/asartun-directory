import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

export function AdminProductManagement() {
  const emptyForm = {
    id: null,
    name: '',
    description: '',
    price: '',
    image_url: '',
    active: true,
    sort_order: '0'
  };
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [search, setSearch] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  useEffect(() => {
    loadItems();
  }, []);

  async function loadItems() {
    try {
      setLoading(true);
      setErrorMessage('');
      const { data, error } = await supabase.rpc('admin_list_product_items');
      if (error) throw error;
      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Admin product catalog load error:', error);
      setErrorMessage(
        error?.message ||
        'Unable to load products. Check that the Product Management database functions have been installed.'
      );
    } finally {
      setLoading(false);
    }
  }

  function editItem(item) {
    setForm({
      id: item.id,
      name: item.name || '',
      description: item.description || '',
      price: String(item.price ?? ''),
      image_url: item.image_url || '',
      active: item.active !== false,
      sort_order: String(item.sort_order ?? 0)
    });
    setImageFile(null);
    setImagePreview('');
    setNotice('');
    setErrorMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    setForm({ ...emptyForm });
    setImageFile(null);
    setImagePreview('');
    setNotice('');
    setErrorMessage('');
  }

  async function saveItem(event) {
    event.preventDefault();
    setNotice('');
    setErrorMessage('');
    const name = form.name.trim();
    const price = Number(form.price);
    const sortOrder = Number(form.sort_order || 0);

    if (!name) {
      setErrorMessage('Enter the product name.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setErrorMessage('Enter a valid selling price.');
      return;
    }
    if (!Number.isInteger(sortOrder)) {
      setErrorMessage('Sort order must be a whole number.');
      return;
    }
    if (!imageFile && form.image_url.trim()) {
      try {
        const imageUrl = new URL(form.image_url.trim());
        if (!['http:', 'https:'].includes(imageUrl.protocol)) {
          throw new Error('Invalid protocol');
        }
      } catch {
        setErrorMessage('Image URL must start with https:// or http://.');
        return;
      }
    }

    let uploadedPath = null;
    try {
      setSaving(true);
      let imageUrlToSave = form.image_url.trim() || null;

      if (imageFile) {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(imageFile.type)) {
          throw new Error('Choose a JPG, PNG, or WEBP image.');
        }
        if (imageFile.size > 5 * 1024 * 1024) {
          throw new Error('Image must be 5MB or smaller.');
        }

        const extension = imageFile.name.split('.').pop()?.toLowerCase() || 'jpg';
        const safeExtension = ['jpg', 'jpeg', 'png', 'webp'].includes(extension) ? extension : 'jpg';
        uploadedPath = `products/${crypto.randomUUID()}.${safeExtension}`;
        const { error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(uploadedPath, imageFile, {
            cacheControl: '3600',
            upsert: false,
            contentType: imageFile.type
          });
        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('product-images')
          .getPublicUrl(uploadedPath);
        imageUrlToSave = publicUrlData?.publicUrl || null;
        if (!imageUrlToSave) throw new Error('Could not create the public image URL.');
      }

      const { error } = await supabase.rpc('admin_save_product_item', {
        p_item_id: form.id || null,
        p_name: name,
        p_description: form.description.trim() || null,
        p_price: price,
        p_image_url: imageUrlToSave,
        p_active: Boolean(form.active),
        p_sort_order: sortOrder
      });
      if (error) throw error;
      setNotice(form.id ? 'Product updated successfully.' : 'Product added successfully.');
      setForm({ ...emptyForm });
      setImageFile(null);
      setImagePreview('');
      await loadItems();
    } catch (error) {
      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from('product-images')
          .remove([uploadedPath]);
        if (cleanupError) console.error('Product image cleanup error:', cleanupError);
      }
      console.error('Admin product save error:', error);
      setErrorMessage(error?.message || 'Unable to save this product.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleItem(item) {
    try {
      setBusyId(item.id);
      setNotice('');
      setErrorMessage('');
      const { error } = await supabase.rpc('admin_set_product_item_active', {
        p_item_id: item.id,
        p_active: item.active === false
      });
      if (error) throw error;
      setNotice(item.active === false ? 'Product activated.' : 'Product deactivated.');
      await loadItems();
    } catch (error) {
      console.error('Admin product status error:', error);
      setErrorMessage(error?.message || 'Unable to change product status.');
    } finally {
      setBusyId(null);
    }
  }

  const filteredItems = items.filter(item => {
    const term = search.trim().toLowerCase();
    return !term || `${item.name || ''} ${item.description || ''}`.toLowerCase().includes(term);
  });

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h3>Product Management</h3>
          <p>Add and update products shown in the customer Product Catalog. Deactivate items instead of deleting them so order history can be preserved.</p>
        </div>
        <button type="button" className="smallbtn" onClick={loadItems} disabled={loading || saving}>
          Refresh Products
        </button>
      </div>

      {notice && <div className="form-card"><p>{notice}</p></div>}
      {errorMessage && <div className="form-card"><p style={{ color: '#b91c1c', whiteSpace: 'pre-wrap' }}>{errorMessage}</p></div>}

      <form className="form-card" onSubmit={saveItem}>
        <h4>{form.id ? 'Edit Product' : 'Add New Product'}</h4>
        <label>Product Name *</label>
        <input value={form.name} onChange={e => setForm(current => ({ ...current, name: e.target.value }))} maxLength={160} required />

        <label>Description</label>
        <textarea value={form.description} onChange={e => setForm(current => ({ ...current, description: e.target.value }))} rows={3} maxLength={2000} placeholder="Describe the product for customers" />

        <label>Selling Price (₦) *</label>
        <input type="number" min="0" step="0.01" value={form.price} onChange={e => setForm(current => ({ ...current, price: e.target.value }))} required />

        <label>Product Image (optional)</label>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={saving}
          onChange={event => {
            const file = event.target.files?.[0] || null;
            if (!file) return;
            if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
              setErrorMessage('Choose a JPG, PNG, or WEBP image.');
              event.target.value = '';
              return;
            }
            if (file.size > 5 * 1024 * 1024) {
              setErrorMessage('Image must be 5MB or smaller.');
              event.target.value = '';
              return;
            }
            setErrorMessage('');
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
          }}
        />
        <p style={{ fontSize: '12px', opacity: 0.75, marginTop: '4px' }}>JPG, PNG, or WEBP. Maximum 5MB. A newly selected image will upload when you save the product.</p>
        {(imagePreview || form.image_url) && (
          <div style={{ margin: '8px 0' }}>
            <img src={imagePreview || form.image_url} alt="Product preview" style={{ maxWidth: '200px', maxHeight: '160px', objectFit: 'contain', borderRadius: '8px' }} onError={e => { e.currentTarget.style.display = 'none'; }} />
            {imageFile && <p style={{ fontSize: '12px' }}>{imageFile.name}</p>}
          </div>
        )}
        {form.image_url && !imageFile && (
          <button type="button" className="smallbtn" onClick={() => setForm(current => ({ ...current, image_url: '' }))} disabled={saving}>Remove current image</button>
        )}

        <label>Display Order</label>
        <input type="number" step="1" value={form.sort_order} onChange={e => setForm(current => ({ ...current, sort_order: e.target.value }))} />

        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px' }}>
          <input type="checkbox" checked={form.active} onChange={e => setForm(current => ({ ...current, active: e.target.checked }))} />
          Show this product to customers
        </label>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '16px' }}>
          <button type="submit" className="smallbtn" disabled={saving}>{saving ? 'Saving...' : form.id ? 'Save Changes' : 'Add Product'}</button>
          {form.id && <button type="button" className="smallbtn" onClick={resetForm} disabled={saving}>Cancel Edit</button>}
        </div>
      </form>

      <div className="form-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <h4 style={{ margin: 0 }}>Catalog Items ({items.length})</h4>
          <input aria-label="Search products" placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} style={{ maxWidth: '300px' }} />
        </div>
        {loading ? <p>Loading catalog...</p> : filteredItems.length === 0 ? <p>No products found.</p> : (
          <div className="admin-table-wrap" style={{ marginTop: '14px' }}>
            <table className="admin-table">
              <thead><tr><th>Product</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredItems.map(item => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.name}</strong>
                      {item.description && <div style={{ fontSize: '12px', opacity: 0.75, maxWidth: '340px' }}>{item.description}</div>}
                    </td>
                    <td>{`₦${Number(item.price || 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}</td>
                    <td><span className={`transaction-status ${item.active === false ? 'status-failed' : 'status-success'}`}>{item.active === false ? 'Inactive' : 'Active'}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button type="button" className="smallbtn" onClick={() => editItem(item)}>Edit</button>
                        <button type="button" className="smallbtn" onClick={() => toggleItem(item)} disabled={busyId === item.id}>{busyId === item.id ? 'Saving...' : item.active === false ? 'Activate' : 'Deactivate'}</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
