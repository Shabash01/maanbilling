// CustomDropdown.jsx - ULTRA FAST CLOSE
import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';
import './CustomDropdown.css';

const CustomDropdown = ({
  options = [],
  value,
  onChange,
  placeholder = "Select an option",
  disabled = false,
  className = "",
  searchable = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [position, setPosition] = useState({ top: 0, left: 0, width: 0 });
  const dropdownRef = useRef(null);
  const headerRef = useRef(null);
  const scrollTimeoutRef = useRef(null);

  // Calculate position for portal - useCallback for optimization
  const updatePosition = useCallback(() => {
    if (headerRef.current) {
      const rect = headerRef.current.getBoundingClientRect();
      setPosition({
        top: rect.bottom,
        left: rect.left,
        width: rect.width
      });
    }
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target) &&
        headerRef.current && !headerRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // ULTRA FAST close on scroll - with immediate execution
  useEffect(() => {
    if (!isOpen) return;

    const handleScroll = () => {
      // Clear any existing timeout
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }

      // INSTANT close - synchronous execution
      scrollTimeoutRef.current = setTimeout(() => {
        setIsOpen(false);
        setSearchTerm('');
      }, 0); // Using 0ms timeout to make it async but immediate
    };

    // Use capture phase for fastest detection
    window.addEventListener('scroll', handleScroll, {
      passive: true,
      capture: true // This makes it detect scroll faster
    });

    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
      window.removeEventListener('scroll', handleScroll, { capture: true });
    };
  }, [isOpen]);

  // Update position when opening - optimized
  useEffect(() => {
    if (isOpen) {
      // Use requestAnimationFrame for fastest DOM update
      requestAnimationFrame(() => {
        updatePosition();
      });
    }
  }, [isOpen, updatePosition]);

  const filteredOptions = searchable
    ? options.filter(option =>
      option.label.toLowerCase().includes(searchTerm.toLowerCase())
    )
    : options;

  // Optimized handler with useCallback
  const handleSelect = useCallback((optionValue) => {
    onChange(optionValue);
    setIsOpen(false);
    setSearchTerm('');
  }, [onChange]);

  const handleKeyDown = (event) => {
    if (disabled) return;

    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (!isOpen) {
          updatePosition();
        }
        setIsOpen(!isOpen);
        break;
      case 'Escape':
        setIsOpen(false);
        setSearchTerm('');
        break;
      case 'ArrowDown':
        event.preventDefault();
        if (!isOpen) {
          updatePosition();
          setIsOpen(true);
        }
        break;
      default:
        break;
    }
  };

  const selectedOption = options.find(opt => opt.value === value);

  // Dropdown List Component for Portal - memoized for performance
  const DropdownList = React.useMemo(() => {
    if (!isOpen) return null;

    return ReactDOM.createPortal(
      <div
        className="dropdown-portal-container"
        style={{
          position: 'fixed',
          top: `${position.top}px`,
          left: `${position.left}px`,
          width: `${position.width}px`
        }}
        ref={dropdownRef}
      >
        <div className="dropdown-list" role="listbox">
          {searchable && (
            <div className="dropdown-search">
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
                autoFocus
              />
            </div>
          )}

          {filteredOptions.length > 0 ? (
            filteredOptions.map(option => (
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
          ) : (
            <div className="no-options-found">
              No options found
            </div>
          )}
        </div>
      </div>,
      document.body
    );
  }, [isOpen, position, searchable, searchTerm, filteredOptions, value, handleSelect]);

  const handleToggle = () => {
    if (!disabled && options.length > 0) {
      if (!isOpen) {
        updatePosition();
      }
      setIsOpen(!isOpen);
    }
  };

  return (
    <>
      <div
        className={`custom-dropdown ${isOpen ? 'open' : ''} ${disabled ? 'disabled' : ''} ${options.length === 0 ? 'no-options' : ''} ${className}`}
      >
        <div
          className="dropdown-header"
          ref={headerRef}
          onClick={handleToggle}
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

          <span className="dropdown-arrow" aria-hidden="true">
            {isOpen ? '▲' : '▼'}
          </span>
        </div>
      </div>

      {DropdownList}
    </>
  );
};

export default React.memo(CustomDropdown);