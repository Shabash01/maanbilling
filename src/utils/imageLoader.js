/**
 * Tries to load an image with multiple format extensions
 * @param {string} basePath - Base path without extension (e.g., '/employees/emp1')
 * @param {string[]} extensions - Array of extensions to try (default: ['webp', 'jpg', 'jpeg', 'png'])
 * @returns {string} - First valid image path found
 */
export const getImagePath = (basePath, extensions = ['webp', 'jpg', 'jpeg', 'png']) => {
  // If basePath already has an extension, return as is
  if (basePath.match(/\.(webp|jpg|jpeg|png|gif|svg)$/i)) {
    return basePath;
  }
  
  // Try the first extension (most common/preferred)
  return `${basePath}.${extensions[0]}`;
};

/**
 * Gets all possible image paths for an employee
 * @param {string} basePath - Base path without extension
 * @returns {string[]} - Array of possible image paths
 */

// utils/imageLoader.js

/**
 * Utility to handle employee image loading with fallbacks
 */

// Default employee images (you can add these to your public folder)
const DEFAULT_EMPLOYEE_IMAGES = {
  'emp1': ['employees/emp1.webp', 'employees/emp1.jpg', 'employees/emp1.png'],
  'emp2': ['employees/emp2.webp', 'employees/emp2.jpg', 'employees/emp2.png'],
  'emp3': ['employees/emp3.webp', 'employees/emp3.jpg', 'employees/emp3.png'],
  'emp4': ['employees/emp4.webp', 'employees/emp4.jpg', 'employees/emp4.png'],
  'emp5': ['employees/emp5.webp', 'employees/emp5.jpg', 'employees/emp5.png']
};

/**
 * Get all possible image paths for an employee
 */
export const getAllImagePaths = (basePath) => {
  if (!basePath) return [];
  
  // If basePath is already a full URL or data URL, return it
  if (basePath.startsWith('http') || basePath.startsWith('data:image') || basePath.startsWith('blob:')) {
    return [basePath];
  }
  
  // If it's an employee ID like 'emp1', get default images
  if (basePath in DEFAULT_EMPLOYEE_IMAGES) {
    return DEFAULT_EMPLOYEE_IMAGES[basePath].map(path => `${import.meta.env.BASE_URL}${path}`);
  }
  
  // If it's a path like '/employees/emp1', try different extensions
  const extensions = ['.webp', '.jpg', '.jpeg', '.png', '.gif'];
  return extensions.map(ext => `${import.meta.env.BASE_URL}${basePath.replace(/^\/+/, '')}${ext}`);
};

/**
 * Check if an image exists
 */
export const checkImageExists = (url) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
};

/**
 * Get the first available image from a list of paths
 */
export const getFirstAvailableImage = async (paths) => {
  for (const path of paths) {
    if (await checkImageExists(path)) {
      return path;
    }
  }
  return null;
};