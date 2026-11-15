import { useEffect, useRef, useState } from 'react';

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [isInput, setIsInput] = useState(false);

  const mousePos = useRef({ x: -100, y: -100 });
  const boxPos = useRef({ x: -100, y: -100 });
  const dotRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const animationFrameId = useRef<number | null>(null);

  useEffect(() => {
    // Only activate for devices with mice or fine pointers
    const mediaQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    setEnabled(mediaQuery.matches);

    const handleMediaChange = (e: MediaQueryListEvent) => setEnabled(e.matches);
    mediaQuery.addEventListener('change', handleMediaChange);

    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const onMouseMove = (e: MouseEvent) => {
      mousePos.current.x = e.clientX;
      mousePos.current.y = e.clientY;
      if (!visible) setVisible(true);

      const target = e.target as HTMLElement | null;
      if (target) {
        const interactive = target.closest(
          'button, a, select, [role="button"], .quiz-option, .nav-link, .student-card, .clickable, .button, [data-cursor="box"], .card, .skill-tag, .chip, .quick-chip'
        );
        const textTarget = target.closest('input[type="text"], input[type="email"], input[type="password"], textarea');

        setIsInput(Boolean(textTarget));
        setHovering(Boolean(interactive));

        if (interactive) {
          const isPrimaryOrDark = Boolean(
            interactive.closest('.button-primary, .brand-mark, .bg-primary, .tag-dark, .active-quiz-card')
          );
          setIsDark(isPrimaryOrDark);
        } else {
          setIsDark(false);
        }
      }
    };

    const onMouseDown = () => setIsMouseDown(true);
    const onMouseUp = () => setIsMouseDown(false);
    const onMouseLeave = () => setVisible(false);
    const onMouseEnter = () => setVisible(true);

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mouseenter', onMouseEnter);

    const render = () => {
      const lerp = 0.22;
      boxPos.current.x += (mousePos.current.x - boxPos.current.x) * lerp;
      boxPos.current.y += (mousePos.current.y - boxPos.current.y) * lerp;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mousePos.current.x}px, ${mousePos.current.y}px, 0)`;
      }

      if (boxRef.current) {
        boxRef.current.style.transform = `translate3d(${boxPos.current.x}px, ${boxPos.current.y}px, 0)`;
      }

      animationFrameId.current = requestAnimationFrame(render);
    };

    animationFrameId.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseenter', onMouseEnter);
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
    };
  }, [enabled, visible]);

  if (!enabled) return null;

  return (
    <div
      className={`nova-cursor-root ${visible ? 'is-visible' : ''} ${hovering ? 'is-hovering' : ''} ${isDark ? 'is-dark' : ''} ${isMouseDown ? 'is-pressed' : ''} ${isInput ? 'is-input' : ''}`}
      aria-hidden="true"
    >
      <div ref={dotRef} className="nova-cursor-dot" />
      <div ref={boxRef} className="nova-cursor-box">
        <span className="box-corner tl" />
        <span className="box-corner tr" />
        <span className="box-corner bl" />
        <span className="box-corner br" />
      </div>
    </div>
  );
}
