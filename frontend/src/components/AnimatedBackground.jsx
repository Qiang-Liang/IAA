import { useEffect, useRef } from "react";

const AnimatedBackground = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    let animationFrameId;
    let dpr = window.devicePixelRatio || 1;

    const configureCanvas = () => {
      dpr = window.devicePixelRatio || 1;
      const { innerWidth, innerHeight } = window;
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      canvas.style.width = `${innerWidth}px`;
      canvas.style.height = `${innerHeight}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
    };

    const blobs = [
      { baseRadius: 0.65, speed: 0.00015, phaseOffset: 0 },
      { baseRadius: 0.55, speed: 0.00018, phaseOffset: 1.3 },
      { baseRadius: 0.7, speed: 0.00012, phaseOffset: 2.6 },
    ];

    const drawFrame = (time) => {
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "rgba(255, 251, 230, 0.9)";
      ctx.fillRect(0, 0, width, height);

      ctx.globalCompositeOperation = "lighter";

      blobs.forEach((blob, index) => {
        const t = time * blob.speed + blob.phaseOffset;
        const x = width * (0.5 + 0.35 * Math.sin(t));
        const y = height * (0.5 + 0.35 * Math.cos(t * 1.1));
        const radius =
          Math.max(width, height) *
          (blob.baseRadius + 0.08 * Math.sin(time * 0.0002 + index));

        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, "rgba(255, 236, 150, 0.45)");
        gradient.addColorStop(0.45, "rgba(255, 222, 120, 0.25)");
        gradient.addColorStop(1, "rgba(255, 255, 255, 0)");

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.globalCompositeOperation = "source-over";
      animationFrameId = requestAnimationFrame(drawFrame);
    };

    configureCanvas();
    window.addEventListener("resize", configureCanvas);
    animationFrameId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", configureCanvas);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="animated-bg"
      aria-hidden="true"
      role="presentation"
    />
  );
};

export default AnimatedBackground;


