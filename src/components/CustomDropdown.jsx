import React, { useState, useEffect, useRef } from 'react';
import './CustomDropdown.css';

const CustomDropdown = ({ 
  options = [], 
  value, 
  onChange, 
  placeholder = "Select an option",
  disabled = false,
  className = ""
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [direction, setDirection] = useState('down');
  const dropdownRef = useRef(null);
  const listRef = useRef(null);

  // Calculate opening direction
  const calculateDirection = () => {
    if (!dropdownRef.current) return 'down';
    
    const rect = dropdownRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const estimatedListHeight = Math.min(300, options.length * 48 + 10);
    
    return spaceBelow < estimatedListHeight && spaceAbove > estimatedListHeight ? 'up' : 'down';
  };

  // Update direction when dropdown opens
  useEffect(() => {
    if (isOpen) {
      const newDirection = calculateDirection();
      setDirection(newDirection);
    }
  }, [isOpen, options.length]);

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const selectedOption = options.find(opt => opt.value === value);

  const handleSelect = (optionValue) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  const handleKeyDown = (event) => {
    if (disabled) return;
    
    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        setIsOpen(!isOpen);
        break;
      case 'ArrowDown':
        event.preventDefault();
        if (!isOpen) setIsOpen(true);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (!isOpen) setIsOpen(true);
        break;
      default:
        break;
    }
  };

  return (
    <div 
      className={`custom-dropdown ${isOpen ? 'open' : ''} ${disabled ? 'disabled' : ''} ${className} ${direction === 'up' ? 'dropdown-up' : ''}`}
      ref={dropdownRef}
    >
      <div 
        className="dropdown-header"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
        tabIndex={disabled ? -1 : 0}
        role="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={selectedOption ? selectedOption.label : placeholder}
      >
        <span className="dropdown-selected">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span className="dropdown-arrow" aria-hidden="true">▼</span>
      </div>
      
      {/* Inline dropdown list that scrolls with the page */}
      {isOpen && (
        <div 
          ref={listRef}
          className={`dropdown-list-container ${direction === 'up' ? 'list-up' : 'list-down'}`}
          role="listbox"
        >
          <div className="dropdown-list">
            {options.length === 0 ? (
              <div className="dropdown-item" style={{ cursor: 'default', color: '#6c757d' }}>
                No options available
              </div>
            ) : (
              options.map(option => (
                <div
                  key={option.value}
                  className={`dropdown-item ${value === option.value ? 'selected' : ''}`}
                  onClick={() => handleSelect(option.value)}
                  role="option"
                  aria-selected={value === option.value}
                >
                  <span className="dropdown-item-label">
                    {option.label}
                  </span>
                  {value === option.value && (
                    <span className="dropdown-check" aria-hidden="true">✓</span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomDropdown;