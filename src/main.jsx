import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { draw } from './art.js';
import { DURATION, newRun, snapshot, STEP, stepRun, updateClock } from './game.js';
import { HEIGHT, ROOMS, TOTAL, WIDTH } from './level.js';
import './style.css';

const controls = new Map([
  ['ArrowLeft', 'left'], ['KeyA', 'left'], ['ArrowRight', 'right'], ['KeyD', 'right'],
  ['ArrowUp', 'up'], ['KeyW', 'up'], ['ArrowDown', 'down'], ['KeyS', 'down'],
  ['Space', 'jump'], ['KeyE', 'action'],
]);

const initialHud = snapshot(newRun(0));
const clockLabel = seconds => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

function Controls() {
  return (
    <div className="controls" id="controls">
      <div><kbd>←</kbd><kbd>→</kbd><span>Движение</span></div>
      <div><kbd>Пробел</kbd><span>Прыжок</span></div>
      <div><kbd>↑</kbd><kbd>↓</kbd><span>Хват и кабель</span></div>
      <div><kbd>E</kbd><span>Действие</span></div>
    </div>
  );
}

function App() {
  const [hud, setHud] = useState(initialHud);
  const [attempt, setAttempt] = useState(0);
  const canvas = useRef(null);
  const playArea = useRef(null);
  const replay = useRef(null);
  const run = useRef(null);
  const room = ROOMS[hud.roomIndex];

  function start() {
    run.current = newRun(performance.now());
    setHud(snapshot(run.current));
    setAttempt(value => value + 1);
  }

  useEffect(() => {
    const surface = playArea.current;
    const display = canvas.current;
    const session = run.current;
    draw(display, session);
    if (!session) return;

    surface.focus({ preventScroll: true });
    const pressedCodes = new Set();
    const pulses = new Set();
    let frames;
    let previous = performance.now();
    let remainder = 0;
    let lastHud = snapshot(session);

    function clearInput() {
      pressedCodes.clear();
      pulses.clear();
      remainder = 0;
      previous = performance.now();
    }

    function keyDown(event) {
      const action = controls.get(event.code);
      if (!action || session.result || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      if (!event.repeat && !pressedCodes.has(event.code)) pulses.add(action);
      pressedCodes.add(event.code);
    }

    function keyUp(event) {
      pressedCodes.delete(event.code);
    }

    function frame(timestamp) {
      updateClock(session, timestamp);
      if (document.visibilityState === 'visible' && !session.result) {
        remainder += Math.min(Math.max(0, timestamp - previous) / 1000, 0.075);
        const held = new Set(Array.from(pressedCodes, code => controls.get(code)));
        while (remainder >= STEP && !session.result) {
          stepRun(session, {
            horizontal: Number(held.has('right')) - Number(held.has('left')),
            up: held.has('up') || pulses.has('up'),
            down: held.has('down') || pulses.has('down'),
            jump: pulses.has('jump'),
            action: pulses.has('action'),
          });
          pulses.clear();
          remainder -= STEP;
        }
      }
      previous = timestamp;
      draw(display, session);
      const next = snapshot(session);
      if (next.roomIndex !== lastHud.roomIndex || next.seconds !== lastHud.seconds ||
        next.count !== lastHud.count || next.message !== lastHud.message ||
        next.action !== lastHud.action || next.result !== lastHud.result) {
        lastHud = next;
        setHud(next);
      }
      if (!session.result) frames = requestAnimationFrame(frame);
    }

    surface.addEventListener('keydown', keyDown);
    surface.addEventListener('keyup', keyUp);
    surface.addEventListener('blur', clearInput);
    window.addEventListener('blur', clearInput);
    document.addEventListener('visibilitychange', clearInput);
    frames = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(frames);
      surface.removeEventListener('keydown', keyDown);
      surface.removeEventListener('keyup', keyUp);
      surface.removeEventListener('blur', clearInput);
      window.removeEventListener('blur', clearInput);
      document.removeEventListener('visibilitychange', clearInput);
    };
  }, [attempt]);

  useEffect(() => {
    if (hud.result) replay.current?.focus({ preventScroll: true });
  }, [hud.result]);

  const playing = attempt > 0 && !hud.result;
  return (
    <main className="shell">
      <header className="masthead">
        <div className="brand"><i aria-hidden="true" /> Prince of SCS</div>
        <div className="floor-name">Этаж 01 <span> / </span> Рабочие места</div>
      </header>
      <section className="console" aria-label="Игра">
        <div className="status-bar">
          <div className="room">
            <span className="status-label">Комната {hud.roomIndex + 1}/{ROOMS.length}</span>
            <strong>{room.name}</strong>
          </div>
          <div className="metrics">
            <div className="findings">
              <span className="status-label">Устранено</span>
              <strong>{hud.count}<span className="muted">/{TOTAL}</span></strong>
            </div>
            <div className={hud.seconds <= 20 ? 'timer timer-low' : 'timer'}>
              <span className="status-label">Время</span>
              <strong>{clockLabel(hud.seconds)}</strong>
            </div>
          </div>
        </div>
        <div className="stage">
          <div
            ref={playArea}
            className="play-area"
            role="region"
            aria-label="Игровая площадка"
            aria-describedby="controls"
            tabIndex={playing ? 0 : -1}
          >
            <canvas ref={canvas} width={WIDTH} height={HEIGHT}>
              Игровая сцена. Управление описано под ней.
            </canvas>
          </div>
          {attempt === 0 && (
            <div className="cover">
              <div className="intro">
                <h1>Prince<br />of SCS<span>.</span></h1>
                <p>Проверь этаж офиса Сбера и доберись до лифта за {DURATION / 60_000} минуты.</p>
                <button className="primary" onClick={start}>Начать аудит <span aria-hidden="true">→</span></button>
              </div>
            </div>
          )}
          {hud.result && (
            <div className="cover result">
              <div className="summary">
                <h1>{hud.result === 'success' ? 'Аудит завершён' : 'Время вышло'}</h1>
                <p>Устранено {hud.count} из {TOTAL}.</p>
                {hud.missed.length > 0 && (
                  <p className="missed">Остались находки — {hud.missed.join(', ')}.</p>
                )}
                <button className="primary" onClick={start} ref={replay}>Новый забег <span aria-hidden="true">↻</span></button>
              </div>
            </div>
          )}
        </div>
        <div className="prompt" aria-live="polite">
          {playing && hud.action && <kbd>E</kbd>}
          {playing && hud.message}
        </div>
      </section>
      <Controls />
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
