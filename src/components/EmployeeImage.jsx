import React, { useState, useEffect } from 'react';
import { getAllImagePaths, checkImageExists } from '../utils/imageLoader';

/**
 * Enhanced Employee Image Component with beautiful placeholders
 */
function EmployeeImage({ 
  basePath, 
  alt, 
  className = '', 
  placeholderClassName = '',
  placeholderText,
  size = 'medium' // small, medium, large
}) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showPlaceholder, setShowPlaceholder] = useState(false);
  const [imagePaths, setImagePaths] = useState([]);
  
  // Define sizes based on the size prop
  const sizeMap = {
    small: { 
      width: 40, 
      height: 40, 
      fontSize: '0.9rem',
      borderRadius: '20px'
    },
    medium: { 
      width: 50, 
      height: 50, 
      fontSize: '1.2rem',
      borderRadius: '25px'
    },
    large: { 
      width: 60, 
      height: 60, 
      fontSize: '1.5rem',
      borderRadius: '30px'
    }
  };

  const currentSize = sizeMap[size] || sizeMap.medium;

  // Generate consistent color based on text
  const getAvatarColor = (text) => {
    const colors = [
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)'
    ];
    
    if (!text) return colors[0];
    
    const hash = text.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    
    return colors[Math.abs(hash) % colors.length];
  };

  useEffect(() => {
    if (basePath) {
      const paths = getAllImagePaths(basePath);
      setImagePaths(paths);
      
      // Check if any image exists
      const checkImages = async () => {
        let foundValid = false;
        for (const path of paths) {
          if (await checkImageExists(path)) {
            foundValid = true;
            break;
          }
        }
        setShowPlaceholder(!foundValid);
      };
      
      checkImages();
    } else {
      setShowPlaceholder(true);
    }
  }, [basePath]);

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

  if (showPlaceholder || !imagePaths.length) {
    const avatarBackground = getAvatarColor(placeholderText || alt);
    const initial = (placeholderText || alt?.charAt(0) || '?').toUpperCase();
    
    return (
      <div 
        className={`employee-avatar-placeholder ${placeholderClassName || ''}`}
        style={{
          width: currentSize.width,
          height: currentSize.height,
          fontSize: currentSize.fontSize,
          borderRadius: currentSize.borderRadius,
          background: avatarBackground,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 'bold'
        }}
        title={alt}
      >
        {initial}
      </div>
    );
  }

  const currentImagePath = imagePaths[currentImageIndex];

  return (
    <img
      src={currentImagePath}
      alt={alt}
      className={`employee-profile-pic ${className}`}
      onError={handleImageError}
      onLoad={handleImageLoad}
      style={{
        width: currentSize.width,
        height: currentSize.height,
        borderRadius: currentSize.borderRadius,
        objectFit: 'cover'
      }}
    />
  );
}

export default EmployeeImage;