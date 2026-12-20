import React, { useState, useEffect, useCallback, useRef } from 'react';
import './BackgroundSlideshow.css'; 

const BackgroundSlideshow = () => {
  console.log('🚀 BackgroundSlideshow component loaded');
  
  // FIXED: Set to 3 since you have only 3 images
  const imageCount = 3; // Updated from 5 to 3
  
  // Create image paths dynamically
  const [backgroundImages] = useState(() => {
    const images = [];
    for (let i = 1; i <= imageCount; i++) {
      // FIXED: Use the correct naming pattern
      // You have: bg1.jpg, bg2.jpg, bg3.jpg
      images.push(`${import.meta.env.BASE_URL}background/bg${i}.jpg`);
    }
    
    console.log('📸 Background images to load:', images);
    return images;
  });

  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [previousImageIndex, setPreviousImageIndex] = useState(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState([]);
  const intervalRef = useRef(null);

  // Function to test if image exists
  const testImageExists = useCallback((url) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        console.log(`✅ Image loaded successfully: ${url}`);
        resolve(true);
      };
      img.onerror = () => {
        console.log(`❌ Failed to load image: ${url}`);
        resolve(false);
      };
      img.src = url;
    });
  }, []);

  // Initialize on mount - test all images
  useEffect(() => {
    console.log('🔍 Testing background images...');
    
    // Test all images
    const testAllImages = async () => {
      const statuses = [];
      let allExist = true;
      
      for (let i = 0; i < backgroundImages.length; i++) {
        const exists = await testImageExists(backgroundImages[i]);
        statuses.push({
          index: i,
          url: backgroundImages[i],
          exists: exists
        });
        
        if (!exists) {
          allExist = false;
        }
      }
      
      setLoadingStatus(statuses);
      setHasError(!allExist);
      
      if (allExist) {
        console.log('✅ All background images loaded successfully');
      } else {
        console.log('⚠️ Some background images failed to load');
      }
    };
    
    testAllImages();

    // Start slideshow interval - only if images exist
    if (!hasError) {
      intervalRef.current = setInterval(() => {
        goToNextImage();
      }, 10000); // 10 seconds
    }

    // Cleanup
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [backgroundImages, testImageExists, hasError]);

  const goToNextImage = useCallback(() => {
    if (isTransitioning || hasError) return;
    
    setIsTransitioning(true);
    setPreviousImageIndex(currentImageIndex);
    
    const nextIndex = (currentImageIndex + 1) % backgroundImages.length;
    
    setTimeout(() => {
      setCurrentImageIndex(nextIndex);
      setTimeout(() => {
        setIsTransitioning(false);
        setPreviousImageIndex(null);
      }, 300);
    }, 1000);
  }, [currentImageIndex, backgroundImages.length, isTransitioning, hasError]);

  const goToImage = useCallback((index) => {
    if (isTransitioning || index === currentImageIndex || hasError) return;
    
    setIsTransitioning(true);
    setPreviousImageIndex(currentImageIndex);
    
    setTimeout(() => {
      setCurrentImageIndex(index);
      setTimeout(() => {
        setIsTransitioning(false);
        setPreviousImageIndex(null);
      }, 300);
    }, 1000);
  }, [currentImageIndex, isTransitioning, hasError]);

  console.log("hasError", hasError);
  console.log("loadingStatus", loadingStatus);

  // If there's an error with images, show gradient backgrounds
  if (hasError) {
    console.log('🎨 Using gradient backgrounds instead of images');
    
    // Show which images failed
    if (loadingStatus.length > 0) {
      const failedImages = loadingStatus.filter(status => !status.exists);
      console.log('Failed images:', failedImages);
    }
    
    const gradientBackgrounds = [
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'
    ];

    return (
      <div className="background-container">
        {/* Gradient backgrounds as fallback */}
        <div 
          className="background-image"
          style={{
            background: gradientBackgrounds[currentImageIndex % gradientBackgrounds.length],
            opacity: 1
          }}
        />
        
        {/* Debug overlay with more info */}
        <div style={{
          position: 'absolute',
          bottom: '20px',
          left: '20px',
          background: 'rgba(0,0,0,0.7)',
          color: 'white',
          padding: '15px',
          borderRadius: '5px',
          fontSize: '12px',
          zIndex: 1000,
          maxWidth: '300px'
        }}>
          <strong>⚠️ Background Image Issue</strong><br/>
          <div style={{ fontSize: '10px', marginTop: '5px' }}>
            Expected images: {backgroundImages.join(', ')}<br/>
            Check: public/background/ folder for:<br/>
            • bg1.jpg<br/>
            • bg2.jpg<br/>
            • bg3.jpg<br/>
            <br/>
            Using fallback gradients
          </div>
        </div>
      </div>
    );
  }

  console.log("backgroundImages", backgroundImages);
  
  // If no images are loaded yet (still checking), show loading
  if (loadingStatus.length === 0) {
    return (
      <div className="background-container">
        <div className="background-image" style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: '14px'
        }}>
          Loading background images...
        </div>
      </div>
    );
  }

  return (
    <div className="background-container">
      {/* Previous image for smooth transition */}
      {previousImageIndex !== null && (
        <div 
          className="background-image previous"
          style={{
            backgroundImage: `url(${backgroundImages[previousImageIndex]})`
          }}
        />
      )}
      
      {/* Current active image */}
      <div 
        className={`background-image ${isTransitioning ? 'fade-out' : 'fade-in'}`}
        style={{
          backgroundImage: `url(${backgroundImages[currentImageIndex]})`
        }}
        onError={(e) => {
          console.error(`❌ Error loading image: ${backgroundImages[currentImageIndex]}`);
          e.target.style.display = 'none';
        }}
      />
            
      {/* Debug info */}
      <div style={{
        position: 'absolute',
        top: '80px',
        right: '20px',
        background: 'rgba(0,0,0,0.5)',
        color: 'white',
        padding: '5px 10px',
        borderRadius: '4px',
        fontSize: '12px',
        zIndex: 1000,
        display: 'none' // Hide in production, remove to debug
      }}>
        Image: {currentImageIndex + 1}/{backgroundImages.length}<br/>
        Path: {backgroundImages[currentImageIndex]}
      </div>
    </div>
  );
};

export default BackgroundSlideshow;