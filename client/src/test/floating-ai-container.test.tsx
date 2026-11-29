import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { FloatingAIContainer } from '../components/FloatingAIContainer';

describe('FloatingAIContainer - Parent Container Aspect Ratio and Layout Adaptation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders in a square parent container (500px x 500px) and adapts to square layout', async () => {
    const { container } = render(
      <div
        id="parent-square-container"
        style={{ width: '500px', height: '500px', position: 'relative' }}
      >
        <FloatingAIContainer />
      </div>
    );

    const floatingComp = container.querySelector('#nova-floating-ai-container');
    expect(floatingComp).toBeTruthy();
    expect(floatingComp?.classList.contains('nova-floating-ai-container')).toBe(true);
    expect(floatingComp?.classList.contains('floating-ai-container')).toBe(true);

    // Verify presence of microphone controls and text input
    const micButtons = screen.getAllByLabelText(/microphone input|start listening|listening to you/i);
    expect(micButtons.length).toBeGreaterThan(0);

    const input = screen.getByLabelText(/select voice language/i);
    expect(input).toBeTruthy();

    const textInput = container.querySelector('#floating-ai-message-input') as HTMLInputElement;
    expect(textInput).toBeTruthy();
    expect(textInput.name).toBe('floatingAiMessage');
    expect(textInput.id).toBe('floating-ai-message-input');

    // Verify rounded corners class and no forced aspect-ratio 1/1
    expect(floatingComp?.classList.contains('rounded-2xl')).toBe(true);
    expect(floatingComp?.getAttribute('style') || '').not.toContain('aspect-ratio: 1');
  });

  it('renders in a wide rectangular parent container (800px x 400px) and adapts to landscape orientation', async () => {
    const { container } = render(
      <div
        id="parent-landscape-container"
        style={{ width: '800px', height: '400px', position: 'relative' }}
      >
        <FloatingAIContainer />
      </div>
    );

    const floatingComp = container.querySelector('#nova-floating-ai-container');
    expect(floatingComp).toBeTruthy();

    // Verify layout detection from content rect (aspect ratio 800/400 = 2.0 -> landscape)
    expect(floatingComp?.getAttribute('data-layout')).toBe('landscape');

    // Verify text composer and microphone controls remain accessible and not clipped
    const textInput = container.querySelector('#floating-ai-message-input');
    expect(textInput).toBeTruthy();
    const micButton = screen.getByRole('button', { name: /send/i });
    expect(micButton).toBeTruthy();
  });

  it('renders in a tall rectangular parent container (360px x 640px) and adapts to portrait orientation', async () => {
    const { container } = render(
      <div
        id="parent-portrait-container"
        style={{ width: '360px', height: '640px', position: 'relative' }}
      >
        <FloatingAIContainer />
      </div>
    );

    const floatingComp = container.querySelector('#nova-floating-ai-container');
    expect(floatingComp).toBeTruthy();

    // Aspect ratio 360/640 = 0.5625 -> portrait
    expect(floatingComp?.getAttribute('data-layout')).toBe('portrait');

    // Controls remain intact and accessible
    const composer = container.querySelector('.floating-ai-composer');
    expect(composer).toBeTruthy();
  });

  it('renders in a compact parent container (320px x 300px) with compact mode active', async () => {
    const { container } = render(
      <div
        id="parent-compact-container"
        style={{ width: '320px', height: '300px', position: 'relative' }}
      >
        <FloatingAIContainer />
      </div>
    );

    const floatingComp = container.querySelector('#nova-floating-ai-container');
    expect(floatingComp).toBeTruthy();
    expect(floatingComp?.getAttribute('data-compact')).toBe('true');
  });

  it('allows switching between voice mode and text chat mode seamlessly', async () => {
    const { container } = render(
      <div style={{ width: '450px', height: '550px' }}>
        <FloatingAIContainer initialMode="voice" />
      </div>
    );

    // Switch to text mode
    const textModeBtn = screen.getByLabelText(/switch to text mode/i);
    act(() => {
      fireEvent.click(textModeBtn);
    });

    expect(screen.getByText(/how can nova assist you\?/i)).toBeTruthy();

    // Type in text input
    const input = container.querySelector('#floating-ai-message-input') as HTMLInputElement;
    expect(input).toBeTruthy();
    act(() => {
      fireEvent.change(input, { target: { value: 'Explain React hooks' } });
    });
    expect(input.value).toBe('Explain React hooks');

    // Switch back to voice mode
    const voiceModeBtn = screen.getByLabelText(/switch to voice mode/i);
    act(() => {
      fireEvent.click(voiceModeBtn);
    });

    expect(screen.getByText(/voice companion ready/i)).toBeTruthy();
  });

  it('ensures all interactive form fields include id and name attributes', () => {
    const { container } = render(
      <div style={{ width: '500px', height: '500px' }}>
        <FloatingAIContainer />
      </div>
    );

    const formElements = container.querySelectorAll('input, select, textarea');
    formElements.forEach((el) => {
      expect(el.hasAttribute('id')).toBe(true);
      expect(el.getAttribute('id')).not.toBe('');
      expect(el.hasAttribute('name')).toBe(true);
      expect(el.getAttribute('name')).not.toBe('');
    });
  });
});
