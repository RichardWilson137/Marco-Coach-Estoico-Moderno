
import React, { useEffect, useRef } from 'react';

interface Props {
  isActive: boolean;
}

const AudioVisualizer: React.FC<Props> = ({ isActive }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!isActive) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrame: number;
    const barCount = 40;
    const barWidth = canvas.width / barCount;
    const heights = new Array(barCount).fill(5);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      for (let i = 0; i < barCount; i++) {
        // Mocking movement for the visualizer as we don't have easy direct access 
        // to the stream's analyzer node here for the sake of simplicity
        const noise = Math.random() * 15;
        heights[i] = Math.max(5, heights[i] * 0.9 + noise * 0.1);
        
        const x = i * barWidth;
        const height = heights[i];
        
        const gradient = ctx.createLinearGradient(0, canvas.height, 0, 0);
        gradient.addColorStop(0, '#f59e0b');
        gradient.addColorStop(1, '#ffffff');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(x + 2, canvas.height - height, barWidth - 4, height);
      }
      
      animationFrame = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animationFrame);
  }, [isActive]);

  return (
    <div className="w-full flex justify-center py-4 opacity-50">
      <canvas 
        ref={canvasRef} 
        width={400} 
        height={60} 
        className="w-full max-w-sm h-12"
      />
    </div>
  );
};

export default AudioVisualizer;
