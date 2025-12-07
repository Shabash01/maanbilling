import React, { useState } from 'react';
import './MonthlyExpense.css';
import CustomDropdown from '../CustomDropdown';

const MonthlyExpense = ({ monthlyItems, monthlyExpenses, onMonthlyExpensesUpdate }) => {
  const [selectedItem, setSelectedItem] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');

  // Calculate subtotal for selected item
  const calculateSubtotal = () => {
    if (!selectedItem) return 0;
    const item = monthlyItems.find(p => p.id === selectedItem);
    return item ? item.price * quantity : 0;
  };

  // Calculate subtotal for custom item
  const calculateCustomSubtotal = () => {
    return customPrice ? parseFloat(customPrice) * quantity : 0;
  };

  // Add item from dropdown
  const addItem = () => {
    if (!selectedItem) {
      alert('Please select an item');
      return;
    }

    const item = monthlyItems.find(p => p.id === selectedItem);
    const newExpense = {
      id: Date.now().toString(),
      name: item.name,
      price: item.price,
      quantity: quantity,
      subtotal: item.price * quantity,
      type: 'fixed',
      timestamp: new Date().toISOString()
    };

    const updatedExpenses = [...monthlyExpenses, newExpense];
    onMonthlyExpensesUpdate(updatedExpenses);

    // Reset form
    setSelectedItem('');
    setQuantity(1);
  };

  // Add custom item
  const addCustomItem = () => {
    if (!customName || !customPrice) {
      alert('Please fill all fields');
      return;
    }

    const price = parseFloat(customPrice);
    if (isNaN(price) || price <= 0) {
      alert('Please enter a valid price');
      return;
    }

    const newExpense = {
      id: Date.now().toString(),
      name: customName,
      price: price,
      quantity: quantity,
      subtotal: price * quantity,
      type: 'custom',
      timestamp: new Date().toISOString()
    };

    const updatedExpenses = [...monthlyExpenses, newExpense];
    onMonthlyExpensesUpdate(updatedExpenses);

    // Reset form
    setCustomName('');
    setCustomPrice('');
    setQuantity(1);
  };

  // Update item in table
  const updateItem = (id, field, value) => {
    const updatedExpenses = monthlyExpenses.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        if (field === 'price' || field === 'quantity') {
          updated.subtotal = updated.price * updated.quantity;
        }
        return updated;
      }
      return item;
    });
    onMonthlyExpensesUpdate(updatedExpenses);
  };

  // Remove item from table
  const removeItem = (id) => {
    const updatedExpenses = monthlyExpenses.filter(item => item.id !== id);
    onMonthlyExpensesUpdate(updatedExpenses);
  };

  const totalAmount = monthlyExpenses.reduce((sum, item) => sum + item.subtotal, 0);

  return (
    <div className="monthly-expense">
      <div className="auto-save-indicator">
        <span className="auto-save-badge">💾 Auto-saving</span>
        <small>All changes are automatically saved to permanent history</small>
      </div>

      <div className="expense-header">
        <h2>Monthly Fixed Expenses</h2>
        <p>Manage your recurring monthly expenses</p>
      </div>

      {/* Item Selection Section */}
      <div className="selection-section">
        <div className="item-selection">
          <h3>Select Fixed Expense</h3>
          <div className="selection-form">
            <div className="form-group">
              <label>Expense Item</label>
              <CustomDropdown
                options={monthlyItems.map(item => ({
                  label: `${item.name} - ₹${item.price}`,
                  value: item.id
                }))}
                value={selectedItem}
                onChange={(value) => setSelectedItem(value)}
                placeholder="Choose expense..."
                className="form-select-dropdown"
                searchable={true}
              />
            </div>

            <div className="form-group">
              <label>Quantity</label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                min="1"
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label>Price</label>
              <div className="price-display">
                ₹{selectedItem ? monthlyItems.find(p => p.id === selectedItem)?.price || 0 : 0}
              </div>
            </div>

            <div className="form-group">
              <label>Subtotal</label>
              <div className="subtotal-display">
                ₹{calculateSubtotal().toFixed(2)}
              </div>
            </div>

            <button onClick={addItem} className="add-btn" disabled={!selectedItem}>
              Add to Table
            </button>
          </div>
        </div>

        <div className="custom-item">
          <h3>Custom Expense</h3>
          <div className="selection-form">
            <div className="form-group">
              <label>Expense Name</label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="form-input"
                placeholder="Enter expense name"
              />
            </div>

            <div className="form-group">
              <label>Quantity</label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                min="1"
                onWheel={(e) => { e.target.blur(); }}
                onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); } }}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label>Price (₹)</label>
              <input
                type="number"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                onWheel={(e) => { e.target.blur(); }}
                onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); } }}
                min="0"
                step="0.01"
                className="form-input"
                placeholder="0.00"
              />
            </div>

            <div className="form-group">
              <label>Subtotal</label>
              <div className="subtotal-display">
                ₹{calculateCustomSubtotal().toFixed(2)}
              </div>
            </div>

            <button onClick={addCustomItem} className="add-btn" disabled={!customName || !customPrice}>
              Add to Table
            </button>
          </div>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="expenses-table-section">
        <div className="table-header">
          <h3>Monthly Expenses Table</h3>
          <div className="table-info">
            <span className="item-count">{monthlyExpenses.length} items</span>
            <span className="auto-save">● Auto-saving to history</span>
          </div>
        </div>

        {monthlyExpenses.length === 0 ? (
          <div className="empty-table">
            <div className="empty-icon">🏢</div>
            <h4>No Monthly Expenses</h4>
            <p>Add monthly expenses using the forms above</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="expenses-table">
              <thead>
                <tr>
                  <th>Expense Name</th>
                  <th>Price (₹)</th>
                  <th>Quantity</th>
                  <th>Subtotal (₹)</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {monthlyExpenses.map(item => (
                  <tr key={item.id}>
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
                        onWheel={(e) => { e.target.blur(); }}
                        onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); } }}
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
                    <td className="subtotal-cell">
                      ₹{item.subtotal.toFixed(2)}
                    </td>
                    <td>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="delete-btn"
                        title="Delete item"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan="3" className="total-label">
                    <strong>Monthly Total:</strong>
                  </td>
                  <td colSpan="2" className="total-amount">
                    <strong>₹{totalAmount.toFixed(2)}</strong>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default MonthlyExpense;