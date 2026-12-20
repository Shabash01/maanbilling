import React, { useRef, useState, useEffect } from 'react';

// Simple signature pad component using HTML5 Canvas
const SignaturePad = ({ onSave, onCancel }) => {
    const canvasRef = useRef(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [hasSignature, setHasSignature] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        // Set canvas size to match display size for correct coordinate mapping
        const resizeCanvas = () => {
            const container = containerRef.current;
            if (container) {
                // Get the computed style width/height or clientWidth
                const rect = container.getBoundingClientRect();
                canvas.width = rect.width;
                canvas.height = 200; // Fixed height from CSS

                // Redraw context settings after resize
                const ctx = canvas.getContext('2d');
                ctx.strokeStyle = '#000000'; // Black signature
                ctx.lineWidth = 2;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
            }
        };

        // Initial resize
        setTimeout(resizeCanvas, 100);
        window.addEventListener('resize', resizeCanvas);

        return () => window.removeEventListener('resize', resizeCanvas);
    }, []);

    // Initialize context
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        // We want white signature on dark background or black on white? 
        // The CSS for .signature-canvas has background: rgba(255, 255, 255, 0.1).
        // The text on the page is white. A white signature is probably best for the dark theme.
        // BUT, the invoice is white paper (usually). 
        // If I draw white on the canvas, it won't show up on the invoice (white background).
        // Solution: Draw white for display, but when saving, invert or save as black?
        // OR: Just draw black. But black on dark background is hard to see.
        // Let's check the invoice background. `InvoiceDisplay.css` says `background: #ffffff`.
        // So for the invoice, we need a dark signature (black/blue).
        // For the UI (BillingForm), it's a dark glassmorphism theme.
        // PROPOSAL: Draw in a high contrast color that works for both or draw in black and style the canvas background to be light in the UI just for the signature area?
        // The CSS `BillingForm.css` (line 344) says `.signature-canvas` has `background: rgba(255, 255, 255, 0.1)`. This is darkish.
        // If I draw black, it might be low contrast.
        // If I draw white, it will be invisible on the invoice.

        // BETTER APPROACH:
        // Draw in a color that works on white (e.g., Black or Dark Blue).
        // Force the canvas background in the UI to be White (or light opaque) so the user sees what they are signing.
        // This is most standard for signatures - "Sign on the dotted line".

        // Let's look at `.signature-dropdown .signature-canvas` in CSS again.
        // It has `background: rgba(255, 255, 255, 0.1);`. This is translucent and effectively dark on a dark background.
        // I will override this inline or in the component to be `background: white` or `rgba(255,255,255,0.9)` so the user sees a "paper" like area to sign.

        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
    }, []);

    const getCoordinates = (e) => {
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();

        let clientX, clientY;

        if (e.touches && e.touches.length > 0) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = e.clientX;
            clientY = e.clientY;
        }

        return {
            x: clientX - rect.left,
            y: clientY - rect.top
        };
    };

    const startDrawing = (e) => {
        e.preventDefault();
        setIsDrawing(true);
        setHasSignature(true);

        const { x, y } = getCoordinates(e);
        const ctx = canvasRef.current.getContext('2d');
        ctx.beginPath();
        ctx.moveTo(x, y);
    };

    const draw = (e) => {
        if (!isDrawing) return;
        e.preventDefault();

        const { x, y } = getCoordinates(e);
        const ctx = canvasRef.current.getContext('2d');
        ctx.lineTo(x, y);
        ctx.stroke();
    };

    const stopDrawing = () => {
        setIsDrawing(false);
    };

    const clear = () => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setHasSignature(false);
    };

    const handleSave = () => {
        if (!hasSignature) {
            alert("Please sign before saving.");
            return;
        }
        const canvas = canvasRef.current;
        const dataUrl = canvas.toDataURL('image/png');
        onSave(dataUrl);
    };

    return (
        <div className="signature-dropdown-wrapper">
            <div className="signature-dropdown" style={{ position: 'relative', top: '0', marginBottom: '20px' }}>
                <div className="signature-dropdown-header">
                    <h4>✍️ Customer Signature</h4>
                    <button className="close-btn" onClick={onCancel} title="Close">×</button>
                </div>

                <div className="signature-canvas-container" ref={containerRef} style={{ background: 'rgba(255,255,255,0.05)' }}>
                    {/* We use a white-ish background for the canvas so black ink works, or we use white ink. 
              Let's try white ink for the dark theme, and then when generating invoice we might need to invert? 
              Actually, HTML5 canvas dataURL captures the pixels. If I draw white pixels, they will be white on the invoice.
              White on white invoice = invisible.
              
              So I MUST draw dark pixels.
              If I draw dark pixels, the background of the canvas in the UI MUST be light enough to see them.
          */}
                    <canvas
                        ref={canvasRef}
                        className="signature-canvas"
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                        onTouchStart={startDrawing}
                        onTouchMove={draw}
                        onTouchEnd={stopDrawing}
                        style={{
                            background: '#ffffff', // Force white background for signature area
                            cursor: 'crosshair',
                            width: '100%',
                            height: '200px',
                            display: 'block'
                        }}
                    />
                </div>

                <div className="signature-instructions">
                    <p>Please sign in the white box above using your mouse or touch screen.</p>
                </div>

                <div className="signature-controls">
                    <button
                        className="clear-btn"
                        onClick={clear}
                        style={{
                            background: 'transparent',
                            border: '1px solid rgba(255,255,255,0.4)',
                            color: 'white',
                            padding: '8px 16px',
                            borderRadius: '6px',
                            cursor: 'pointer'
                        }}
                    >
                        Clear
                    </button>
                    <div className="signature-action-buttons">
                        <button
                            className="save-btn"
                            onClick={handleSave}
                            style={{
                                background: '#28a745',
                                border: 'none',
                                color: 'white',
                                padding: '8px 20px',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontWeight: '600'
                            }}
                        >
                            Confirm Signature
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SignaturePad;
