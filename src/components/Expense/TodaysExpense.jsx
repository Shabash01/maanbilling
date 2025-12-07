import React, { useState, useEffect } from 'react';
import './TodaysExpense.css';
import CustomDropdown from '../CustomDropdown';

const TodaysExpense = ({ products, monthlyItems, todayExpenses, onTodayExpensesUpdate }) => {
  const [selectedProduct, setSelectedProduct] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [customQty, setCustomQty] = useState(1);

  // Load form state from localStorage
  useEffect(() => {
    const savedFormState = localStorage.getItem('expenseFormState');
    if (savedFormState) {
      const formState = JSON.parse(savedFormState);
      setSelectedProduct(formState.selectedProduct || '');
      setQuantity(formState.quantity || 1);
      setCustomName(formState.customName || '');
      setCustomPrice(formState.customPrice || '');
      setCustomQty(formState.customQty || 1);
    }
  }, []);

  // Save form state to localStorage
  useEffect(() => {
    const formState = {
      selectedProduct,
      quantity,
      customName,
      customPrice,
      customQty,
      lastSaved: new Date().toISOString()
    };
    localStorage.setItem('expenseFormState', JSON.stringify(formState));
  }, [selectedProduct, quantity, customName, customPrice, customQty]);

  const calculateProductTotal = () => {
    if (!selectedProduct) return 0;
    const product = products.find(p => p.id === selectedProduct);
    return product ? product.price * quantity : 0;
  };

  const calculateCustomTotal = () => {
    return customPrice ? parseFloat(customPrice) * customQty : 0;
  };

  const addProductExpense = () => {
    if (!selectedProduct) {
      alert('Please select a product');
      return;
    }

    const product = products.find(p => p.id === selectedProduct);
    const newItem = {
      id: Date.now().toString(),
      type: 'product',
      name: product.name,
      price: product.price,
      quantity: quantity,
      total: product.price * quantity,
      timestamp: new Date().toISOString()
    };

    const updatedExpenses = [...todayExpenses, newItem];
    onTodayExpensesUpdate(updatedExpenses);
    setSelectedProduct('');
    setQuantity(1);
  };

  const addCustomExpense = () => {
    if (!customName || !customPrice) {
      alert('Please fill all custom expense fields');
      return;
    }

    const price = parseFloat(customPrice);
    if (isNaN(price) || price <= 0) {
      alert('Please enter a valid price');
      return;
    }

    const newItem = {
      id: Date.now().toString(),
      type: 'custom',
      name: customName,
      price: price,
      quantity: customQty,
      total: price * customQty,
      timestamp: new Date().toISOString()
    };

    const updatedExpenses = [...todayExpenses, newItem];
    onTodayExpensesUpdate(updatedExpenses);
    setCustomName('');
    setCustomPrice('');
    setCustomQty(1);
  };

  const updateItem = (id, field, value) => {
    const updatedExpenses = todayExpenses.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        if (field === 'price' || field === 'quantity') {
          updated.total = updated.price * updated.quantity;
        }
        return updated;
      }
      return item;
    });
    onTodayExpensesUpdate(updatedExpenses);
  };

  const removeItem = (id) => {
    const updatedExpenses = todayExpenses.filter(item => item.id !== id);
    onTodayExpensesUpdate(updatedExpenses);
  };

  const totalAmount = todayExpenses.reduce((sum, item) => sum + item.total, 0);

  return (
    <div className="todays-expense">
      <div className="auto-save-indicator">
        <span className="auto-save-badge">💾 Auto-saving</span>
        <small>All changes are automatically saved to history</small>
      </div>

      <div className="expense-section">
        <h3>Product Expense</h3>
        <div className="input-group">
          <CustomDropdown
            options={products.map(product => ({
              label: `${product.name} - ₹${product.price}`,
              value: product.id
            }))}
            value={selectedProduct}
            onChange={(value) => setSelectedProduct(value)}
            placeholder="Select Product"
            className="form-select-dropdown"
            searchable={true}
          />

          <input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
            min="1"
            className="form-input"
            placeholder="Qty"
          />

          <div className="total-display">
            Total: ₹{calculateProductTotal()}
          </div>

          <button onClick={addProductExpense} className="add-btn">
            Add Product
          </button>
        </div>
      </div>

      <div className="expense-section">
        <h3>Custom Expense</h3>
        <div className="input-group">
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            onWheel={(e) => { e.target.blur(); }}
            onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); } }}
            className="form-input"
            placeholder="Expense Name"
          />

          <input
            type="number"
            value={customPrice}
            onChange={(e) => setCustomPrice(e.target.value)}
            onWheel={(e) => { e.target.blur(); }}
            onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); } }}
            min="0"
            step="0.01"
            className="form-input"
            placeholder="Price"
          />

          <input
            type="number"
            value={customQty}
            onChange={(e) => setCustomQty(Math.max(1, parseInt(e.target.value) || 1))}
            onWheel={(e) => e.preventDefault()}
            min="1"
            className="form-input"
            placeholder="Qty"
          />

          <div className="total-display">
            Total: ₹{calculateCustomTotal()}
          </div>

          <button onClick={addCustomExpense} className="add-btn">
            Add Custom
          </button>
        </div>
      </div>

      {todayExpenses.length > 0 && (
        <div className="expense-table-section">
          <div className="table-header">
            <h3>Today's Expenses</h3>
            <div className="table-info">
              <span className="item-count">{todayExpenses.length} items</span>
              <span className="reset-info">Resets daily at 12:00 PM</span>
            </div>
          </div>

          <table className="expense-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Name</th>
                <th>Price</th>
                <th>Qty</th>
                <th>Total</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {todayExpenses.map(item => (
                <tr key={item.id}>
                  <td>
                    <span className={`type-badge ${item.type}`}>
                      {item.type}
                    </span>
                  </td>
                  <td>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                      className="editable-input"
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      value={item.price}
                      onChange={(e) => updateItem(item.id, 'price', parseFloat(e.target.value) || 0)}
                      min="0"
                      step="0.01"
                      className="editable-input"
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateItem(item.id, 'quantity', Math.max(1, parseInt(e.target.value) || 1))}
                      min="1"
                      className="editable-input"
                    />
                  </td>
                  <td className="total-cell">
                    ₹{item.total.toFixed(2)}
                  </td>
                  <td>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="delete-btn"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="expense-summary">
            <div className="total-amount">
              <strong>Today's Total: ₹{totalAmount.toFixed(2)}</strong>
            </div>
          </div>
        </div>
      )}

      {todayExpenses.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <h3>No Expenses Today</h3>
          <p>Start adding expenses using the forms above</p>
          <div className="reset-info">
            <small>Today's table resets daily at 12:00 PM. All data is automatically saved to history.</small>
          </div>
        </div>
      )}
    </div>
  );
};

export default TodaysExpense;