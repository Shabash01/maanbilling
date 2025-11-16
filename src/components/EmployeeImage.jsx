import React, { useState } from 'react';
import { getAllImagePaths } from '../utils/imageLoader';

/**
 * Enhanced Employee Image Component with beautiful placeholders
 */
function EmployeeImage({ 
  basePath, 
  alt, 
  className, 
  placeholderClassName,
  placeholderText,
  size = 'medium' // small, medium, large
}) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showPlaceholder, setShowPlaceholder] = useState(false);
  
  const imagePaths = getAllImagePaths(basePath);
  const currentImagePath = imagePaths[currentImageIndex];

  // Generate consistent color based on text
  const getAvatarColor = (text) => {
    const colors = ['color-1', 'color-2', 'color-3', 'color-4', 'color-5', 'color-6'];
    if (!text) return colors[0];
    
    const hash = text.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    
    return colors[Math.abs(hash) % colors.length];
  };

  const handleImageError = () => {
    if (currentImageIndex < imagePaths.length - 1) {
      setCurrentImageIndex(currentImageIndex + 1);
    } else {
      setShowPlaceholder(true);
    }
  };

  const handleImageLoad = () => {
    setShowPlaceholder(false);
  };

  if (showPlaceholder) {
    const colorClass = getAvatarColor(placeholderText || alt);
    const sizeClass = size === 'large' ? 'employee-avatar-placeholder-large' : 'employee-avatar-placeholder';
    const initial = (placeholderText || alt?.charAt(0) || '?').toUpperCase();
    
    return (
      <div 
        className={`${sizeClass} ${colorClass} ${placeholderClassName || ''}`}
        title={alt}
      >
        {initial}
      </div>
    );
  }

  return (
    <img
      src={currentImagePath}
      alt={alt}
      className={className}
      onError={handleImageError}
      onLoad={handleImageLoad}
    />
  );
}

export default EmployeeImage;