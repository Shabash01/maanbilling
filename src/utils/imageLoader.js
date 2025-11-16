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
export const getAllImagePaths = (basePath) => {
  const extensions = ['webp', 'jpg', 'jpeg', 'png'];
  return extensions.map(ext => `${basePath}.${ext}`);
};

