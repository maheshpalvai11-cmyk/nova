import { useEffect, useRef, useState } from 'react';

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [isInput, setIsInput] = useState(false);

  const visibleRef = useRef(false);
  const mousePos = useRef({ x: -100, y: -100 });
  const hoveredElRef = useRef<HTMLElement | null>(null);
  const targetRectRef = useRef<{ left: number; top: number; width: number; height: number; borderRadius: number } | null>(null);
  const isInputRef = useRef(false);
  const isPressedRef = useRef(false);

  const currentBox = useRef({
    x: -100,
    y: -100,
    w: 28,
    h: 28,
    r: 7,
  });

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

    const measureTarget = (el: HTMLElement) => {
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      const rad = parseFloat(style.borderRadius) || 8;
      targetRectRef.current = {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        borderRadius: rad,
      };
    };

    const interactiveSelector =
      'button, a, select, summary, label, [role="button"], [role="tab"], [role="checkbox"], [role="radio"], [role="switch"], [role="option"], .quiz-option, .nav-link, .nav-item, .clickable, .button, [data-cursor="box"], .card, .badge, .chip, .skill-tag, .quick-chip, .suggestion-chip, .icon-button, .connection-card, .group-card, .tab, .pill, .filter-chip';

    const onMouseMove = (e: MouseEvent) => {
      mousePos.current.x = e.clientX;
      mousePos.current.y = e.clientY;

      if (!visibleRef.current) {
        visibleRef.current = true;
        setVisible(true);
        currentBox.current.x = e.clientX;
        currentBox.current.y = e.clientY;
      }

      const target = e.target as HTMLElement | null;
      if (target) {
        const textTarget = target.closest<HTMLElement>('input, textarea, [contenteditable="true"]');
        const isInputNow = Boolean(textTarget);
        isInputRef.current = isInputNow;
        setIsInput(isInputNow);

        const interactive = !isInputNow ? target.closest<HTMLElement>(interactiveSelector) : null;
        const isInteractiveNow = Boolean(interactive);
        setHovering(isInteractiveNow);

        if (isInteractiveNow && interactive) {
          hoveredElRef.current = interactive;
          measureTarget(interactive);

          const isPrimaryOrDark = Boolean(
            interactive.closest('.button-primary, .brand-mark, .bg-primary, .tag-dark, .active-quiz-card, [data-theme="dark"]')
          );
          setIsDark(isPrimaryOrDark);
        } else {
          hoveredElRef.current = null;
          targetRectRef.current = null;
          setIsDark(false);
        }
      }
    };

    const onScroll = () => {
      if (hoveredElRef.current && document.contains(hoveredElRef.current)) {
        measureTarget(hoveredElRef.current);
      } else {
        hoveredElRef.current = null;
        targetRectRef.current = null;
      }
    };

    const onMouseDown = () => {
      isPressedRef.current = true;
      setIsMouseDown(true);
    };

    const onMouseUp = () => {
      isPressedRef.current = false;
      setIsMouseDown(false);
    };

    const onMouseLeave = () => {
      visibleRef.current = false;
      setVisible(false);
    };

    const onMouseEnter = () => {
      visibleRef.current = true;
      setVisible(true);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mouseenter', onMouseEnter);

    const render = () => {
      // If currently locked to an element, keep track of its live position (e.g. during scroll or CSS transitions)
      if (hoveredElRef.current) {
        if (document.contains(hoveredElRef.current)) {
          const rect = hoveredElRef.current.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            targetRectRef.current = {
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height,
              borderRadius: targetRectRef.current?.borderRadius ?? 8,
            };
          }
        } else {
          hoveredElRef.current = null;
          targetRectRef.current = null;
        }
      }

      let targetX = mousePos.current.x;
      let targetY = mousePos.current.y;
      let targetW = 28;
      let targetH = 28;
      let targetR = 7;

      if (isInputRef.current) {
        targetW = 3;
        targetH = 22;
        targetR = 2;
        targetX = mousePos.current.x;
        targetY = mousePos.current.y;
      } else if (targetRectRef.current) {
        const r = targetRectRef.current;
        const maxW = 540;
        const maxH = 320;

        if (r.width > 0 && r.height > 0) {
          if (r.width <= maxW && r.height <= maxH) {
            // Adaptive box: compress for small chips/icons, expand to fit larger buttons/options/cards
            const isSmall = r.width < 50 || r.height < 40;
            const padX = isSmall ? 4 : 8;
            const padY = isSmall ? 4 : 6;
            targetW = Math.round(r.width + padX * 2);
            targetH = Math.round(r.height + padY * 2);
            targetR = Math.min(Math.round(r.borderRadius + 3), Math.round(targetH / 2));

            // Magnetic snap: locks and fixes into the element with subtle pointer tracking
            const centerX = r.left + r.width / 2;
            const centerY = r.top + r.height / 2;
            const pullX = (mousePos.current.x - centerX) * 0.12;
            const pullY = (mousePos.current.y - centerY) * 0.12;
            targetX = centerX + pullX;
            targetY = centerY + pullY;
          } else {
            // Large container: comfortable highlight
            targetW = 64;
            targetH = 64;
            targetR = 12;
            targetX = mousePos.current.x;
            targetY = mousePos.current.y;
          }
        }
      }

      const posLerp = targetRectRef.current ? 0.28 : 0.22;
      const sizeLerp = 0.24;

      currentBox.current.x += (targetX - currentBox.current.x) * posLerp;
      currentBox.current.y += (targetY - currentBox.current.y) * posLerp;
      currentBox.current.w += (targetW - currentBox.current.w) * sizeLerp;
      currentBox.current.h += (targetH - currentBox.current.h) * sizeLerp;
      currentBox.current.r += (targetR - currentBox.current.r) * sizeLerp;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mousePos.current.x}px, ${mousePos.current.y}px, 0)`;
      }

      if (boxRef.current) {
        const w = Math.round(currentBox.current.w);
        const h = Math.round(currentBox.current.h);
        const x = Math.round(currentBox.current.x - w / 2);
        const y = Math.round(currentBox.current.y - h / 2);
        const r = Math.round(currentBox.current.r);
        const scale = isPressedRef.current ? 0.95 : 1;

        boxRef.current.style.width = `${w}px`;
        boxRef.current.style.height = `${h}px`;
        boxRef.current.style.borderRadius = `${r}px`;
        boxRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
      }

      animationFrameId.current = requestAnimationFrame(render);
    };

    animationFrameId.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseenter', onMouseEnter);
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
    };
  }, [enabled]);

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
