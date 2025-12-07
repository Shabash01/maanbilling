import React, { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import './CustomizeHistory.css';

const CustomizeHistory = ({ products, monthlyItems, history, onUpdateProducts, onUpdateMonthlyItems }) => {
  const [activeSection, setActiveSection] = useState(() => {
    // Load active section from localStorage
    return localStorage.getItem('customizeActiveSection') || 'customize';
  });
  const [newProduct, setNewProduct] = useState({ name: '', price: '' });
  const [newMonthlyItem, setNewMonthlyItem] = useState({ name: '', price: '' });
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingMonthlyItem, setEditingMonthlyItem] = useState(null);

  // Save active section to localStorage
  useEffect(() => {
    localStorage.setItem('customizeActiveSection', activeSection);
  }, [activeSection]);

  // Load form state from localStorage
  useEffect(() => {
    const savedFormState = localStorage.getItem('customizeFormState');
    if (savedFormState) {
      const formState = JSON.parse(savedFormState);
      setNewProduct(formState.newProduct || { name: '', price: '' });
      setNewMonthlyItem(formState.newMonthlyItem || { name: '', price: '' });
    }
  }, []);

  // Save form state to localStorage
  useEffect(() => {
    const formState = {
      newProduct,
      newMonthlyItem,
      lastSaved: new Date().toISOString()
    };
    localStorage.setItem('customizeFormState', JSON.stringify(formState));
  }, [newProduct, newMonthlyItem]);

  console.log('History data in CustomizeHistory:', history);

  // Product Management
  const addProduct = () => {
    if (newProduct.name && newProduct.price) {
      const product = {
        id: Date.now().toString(),
        name: newProduct.name.trim(),
        price: parseFloat(newProduct.price) || 0
      };
      onUpdateProducts([...products, product]);
      setNewProduct({ name: '', price: '' });
    }
  };

  const editProduct = (product) => {
    setEditingProduct(product);
    setNewProduct({ name: product.name, price: product.price.toString() });
  };

  const updateProduct = () => {
    if (editingProduct && newProduct.name && newProduct.price) {
      const updatedProducts = products.map(p =>
        p.id === editingProduct.id
          ? { ...p, name: newProduct.name.trim(), price: parseFloat(newProduct.price) || 0 }
          : p
      );
      onUpdateProducts(updatedProducts);
      setEditingProduct(null);
      setNewProduct({ name: '', price: '' });
    }
  };

  const deleteProduct = (id) => {
    if (window.confirm('Delete this product?')) {
      onUpdateProducts(products.filter(p => p.id !== id));
      if (editingProduct?.id === id) {
        setEditingProduct(null);
        setNewProduct({ name: '', price: '' });
      }
    }
  };

  // Monthly Items Management
  const addMonthlyItem = () => {
    if (newMonthlyItem.name && newMonthlyItem.price) {
      const item = {
        id: Date.now().toString(),
        name: newMonthlyItem.name.trim(),
        price: parseFloat(newMonthlyItem.price) || 0
      };
      onUpdateMonthlyItems([...monthlyItems, item]);
      setNewMonthlyItem({ name: '', price: '' });
    }
  };

  const editMonthlyItem = (item) => {
    setEditingMonthlyItem(item);
    setNewMonthlyItem({ name: item.name, price: item.price.toString() });
  };

  const updateMonthlyItem = () => {
    if (editingMonthlyItem && newMonthlyItem.name && newMonthlyItem.price) {
      const updatedItems = monthlyItems.map(i =>
        i.id === editingMonthlyItem.id
          ? { ...i, name: newMonthlyItem.name.trim(), price: parseFloat(newMonthlyItem.price) || 0 }
          : i
      );
      onUpdateMonthlyItems(updatedItems);
      setEditingMonthlyItem(null);
      setNewMonthlyItem({ name: '', price: '' });
    }
  };

  const deleteMonthlyItem = (id) => {
    if (window.confirm('Delete this monthly item?')) {
      onUpdateMonthlyItems(monthlyItems.filter(i => i.id !== id));
      if (editingMonthlyItem?.id === id) {
        setEditingMonthlyItem(null);
        setNewMonthlyItem({ name: '', price: '' });
      }
    }
  };

  // Filter and group history
  const dailyHistory = history
    .filter(record => record.type === 'daily')
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const monthlyHistory = history
    .filter(record => record.type === 'monthly')
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  console.log('Daily history:', dailyHistory);
  console.log('Monthly history:', monthlyHistory);

  return (
    <div className="customize-history">
      <div className="page-header">
        <h2>Customize & History</h2>
        <p>Manage your expense items and view permanent historical data</p>
        <div className="history-stats">
          <span className="stat-badge">📊 Total Records: {history.length}</span>
          <span className="stat-badge">📅 Daily: {dailyHistory.length}</span>
          <span className="stat-badge">🏢 Monthly: {monthlyHistory.length}</span>
          <span className="stat-badge">💾 Auto-saved</span>
        </div>
      </div>

      <div className="section-tabs">
        <button 
          className={`section-tab ${activeSection === 'customize' ? 'active' : ''}`}
          onClick={() => setActiveSection('customize')}
        >
          ⚙️ Customize
        </button>
        <button 
          className={`section-tab ${activeSection === 'history' ? 'active' : ''}`}
          onClick={() => setActiveSection('history')}
        >
          📊 History ({history.length})
        </button>
      </div>

      <div className="section-content">
        {activeSection === 'customize' && (
          <div className="customize-section">
            {/* Today's Expense Products */}
            <div className="customize-card">
              <h3>Today's Expense Products</h3>
              <div className="add-form">
                <input
                  type="text"
                  placeholder="Product name"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, name: e.target.value }))}
                  className="form-input"
                />
                <input
                  type="number"
                  placeholder="Price"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, price: e.target.value }))}
                  onWheel={(e) => {e.target.blur();}}
                  onKeyDown={(e) => {if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {e.preventDefault();}}}
                  className="form-input"
                />
                {editingProduct ? (
                  <>
                    <button onClick={updateProduct} className="save-btn">Update</button>
                    <button onClick={() => { setEditingProduct(null); setNewProduct({ name: '', price: '' }); }} className="cancel-btn">Cancel</button>
                  </>
                ) : (
                  <button onClick={addProduct} className="add-btn">Add Product</button>
                )}
              </div>
              
              <div className="items-list">
                <h4>Available Products ({products.length})</h4>
                {products.length === 0 ? (
                  <p className="no-items">No products added</p>
                ) : (
                  products.map(product => (
                    <div key={product.id} className="item-row">
                      <span className="item-name">{product.name}</span>
                      <span className="item-price">₹{product.price}</span>
                      <div className="item-actions">
                        <button onClick={() => editProduct(product)} className="edit-btn">Edit</button>
                        <button onClick={() => deleteProduct(product.id)} className="delete-btn">Delete</button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Monthly Expense Items */}
            <div className="customize-card">
              <h3>Monthly Fixed Expense Items</h3>
              <div className="add-form">
                <input
                  type="text"
                  placeholder="Expense name"
                  value={newMonthlyItem.name}
                  onChange={(e) => setNewMonthlyItem(prev => ({ ...prev, name: e.target.value }))}
                  className="form-input"
                />
                <input
                  type="number"
                  placeholder="Price"
                  value={newMonthlyItem.price}
                  onChange={(e) => setNewMonthlyItem(prev => ({ ...prev, price: e.target.value }))}
                  onWheel={(e) => {e.target.blur();}}
                  onKeyDown={(e) => {if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {e.preventDefault();}}}
                  className="form-input"
                />
                {editingMonthlyItem ? (
                  <>
                    <button onClick={updateMonthlyItem} className="save-btn">Update</button>
                    <button onClick={() => { setEditingMonthlyItem(null); setNewMonthlyItem({ name: '', price: '' }); }} className="cancel-btn">Cancel</button>
                  </>
                ) : (
                  <button onClick={addMonthlyItem} className="add-btn">Add Item</button>
                )}
              </div>
              
              <div className="items-list">
                <h4>Available Items ({monthlyItems.length})</h4>
                {monthlyItems.length === 0 ? (
                  <p className="no-items">No monthly items added</p>
                ) : (
                  monthlyItems.map(item => (
                    <div key={item.id} className="item-row">
                      <span className="item-name">{item.name}</span>
                      <span className="item-price">₹{item.price}</span>
                      <div className="item-actions">
                        <button onClick={() => editMonthlyItem(item)} className="edit-btn">Edit</button>
                        <button onClick={() => deleteMonthlyItem(item.id)} className="delete-btn">Delete</button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {activeSection === 'history' && (
          <div className="history-section">
            {/* Daily Expenses History */}
            <div className="history-card">
              <h3>📝 Daily Expenses History ({dailyHistory.length})</h3>
              {dailyHistory.length === 0 ? (
                <div className="no-history">
                  <div className="empty-icon">📊</div>
                  <h4>No Daily Expense History</h4>
                  <p>Add expenses in Today's Expense page to see records here</p>
                </div>
              ) : (
                dailyHistory.map(record => (
                  <div key={record.id} className="history-record">
                    <div className="record-header">
                      <span className="record-date">
                        {record.day ? record.day : format(parseISO(record.date), 'MMM dd, yyyy')}
                      </span>
                      <span className="record-total">₹{record.totalAmount?.toFixed(2)}</span>
                    </div>
                    <div className="record-items">
                      {record.items?.map((item, index) => (
                        <span key={index} className="item-tag">
                          {item.name} (Qty: {item.quantity}) - ₹{item.total?.toFixed(2) || item.subtotal?.toFixed(2)}
                        </span>
                      ))}
                    </div>
                    <div className="record-footer">
                      <small>Last updated: {format(parseISO(record.timestamp), 'MMM dd, hh:mm a')}</small>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Monthly Expenses History */}
            <div className="history-card">
              <h3>📅 Monthly Expenses History ({monthlyHistory.length})</h3>
              {monthlyHistory.length === 0 ? (
                <div className="no-history">
                  <div className="empty-icon">🏢</div>
                  <h4>No Monthly Expense History</h4>
                  <p>Add expenses in Monthly Expense page to see records here</p>
                </div>
              ) : (
                monthlyHistory.map(record => (
                  <div key={record.id} className="history-record">
                    <div className="record-header">
                      <span className="record-date">
                        {record.month ? format(new Date(record.month + '-01'), 'MMMM yyyy') : format(parseISO(record.date), 'MMMM yyyy')}
                      </span>
                      <span className="record-total">₹{record.totalAmount?.toFixed(2)}</span>
                    </div>
                    <div className="record-items">
                      {record.items?.map((item, index) => (
                        <span key={index} className="item-tag">
                          {item.name} - ₹{item.price} × {item.quantity} = ₹{item.subtotal?.toFixed(2)}
                        </span>
                      ))}
                    </div>
                    <div className="record-footer">
                      <small>Last updated: {format(parseISO(record.timestamp), 'MMM dd, hh:mm a')}</small>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomizeHistory;