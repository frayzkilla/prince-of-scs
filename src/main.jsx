import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { draw } from './art.js';
import { newRun, snapshot, STEP, stepRun, updateClock } from './game.js';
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
    <aside className="controls" id="controls" aria-label="Управление">
      <div><span>Движение</span><div className="keys"><kbd>←</kbd><kbd>→</kbd></div></div>
      <div><span>Прыжок</span><div className="keys"><kbd>Пробел</kbd></div></div>
      <div><span>Ползти</span><div className="keys"><kbd>↑</kbd><kbd>↓</kbd></div></div>
      <div><span>Фиксация</span><div className="keys"><kbd>E</kbd></div></div>
    </aside>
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
      if (event.repeat || pressedCodes.has(event.code)) return;
      pulses.add(action);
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
          const outcome = stepRun(session, {
            horizontal: Number(held.has('right')) - Number(held.has('left')),
            up: held.has('up') || pulses.has('up'),
            down: held.has('down') || pulses.has('down'),
            jump: pulses.has('jump'),
            action: pulses.has('action'),
          });
          if (outcome === 'restart') {
            Object.assign(session, newRun(timestamp));
            clearInput();
            break;
          }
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
      <h1 className="game-title">Prince <span>of SCS</span></h1>
      <section className="console" aria-label="Игра">
        <div className="status-bar">
          <div className="room">
            <span className="status-label">Комната {hud.roomIndex + 1}/{ROOMS.length}</span>
            <strong>{room.name}</strong>
          </div>
          <div className="metrics">
            <div className="findings">
              <span className="status-label">Зафиксировано</span>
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
              Игровая сцена. Клавиши приведены в справке по управлению.
            </canvas>
          </div>
          {attempt === 0 && (
            <div className="cover">
              <div className="intro">
                <p>Проверь этаж и доберись до лифта. Время ограничено. Успеешь?</p>
                <button className="primary" onClick={start}>Начать проверку <span aria-hidden="true">→</span></button>
              </div>
            </div>
          )}
          {hud.result && (
            <div className="cover result">
              <div className="summary">
                <h2>{hud.result === 'success' ? 'Проверка завершена' : 'Сроки сорваны, начальник зол'}</h2>
                <p>Зафиксировано {hud.count} из {TOTAL}.</p>
                {hud.count < TOTAL && (
                  <p className="missed">Не все нарушения найдены</p>
                )}
                <button className="primary" onClick={start} ref={replay}>Новая проверка <span aria-hidden="true">↻</span></button>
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
