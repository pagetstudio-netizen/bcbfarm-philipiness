import "./_group.css";
import type { CSSProperties } from "react";

const prizes = [100, 200, 300, 500, 1500, 5000, 7000, 30000, 35000];
const examples = [100, 200, 300, 100, 500, 200];

export function BcbFarmWheelGame() {
  return (
    <main className="bcb-wheel-preview">
      <style>{`
        .bcb-wheel-preview {
          min-height: 100dvh;
          overflow: hidden;
          padding: 12px 12px 24px;
          background: #139856;
          color: #243027;
          font-family: Inter, Arial, sans-serif;
        }
        .bcb-wheel-preview * { box-sizing: border-box; }
        .bcb-wheel-content {
          display: flex;
          width: min(100%, 512px);
          margin: 0 auto;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }
        .bcb-wheel-frame {
          position: relative;
          width: min(78vw, 390px, 39dvh);
          aspect-ratio: 1;
          border: 7px solid #f9f5e5;
          border-radius: 50%;
          background: #fff;
          box-shadow: 0 2px 5px #003c2040, inset 0 0 0 2px #14503020;
        }
        .bcb-wheel {
          position: absolute;
          inset: 0;
          overflow: hidden;
          border: 2px solid #1e653838;
          border-radius: 50%;
          background: conic-gradient(#f6d45c 0deg 40deg, #fffdf5 40deg 80deg, #f6d45c 80deg 120deg, #fffdf5 120deg 160deg, #f6d45c 160deg 200deg, #fffdf5 200deg 240deg, #f6d45c 240deg 280deg, #fffdf5 280deg 320deg, #f6d45c 320deg 360deg);
        }
        .bcb-wheel-label {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 54px;
          color: #366440;
          font-size: 11px;
          font-weight: 800;
          text-align: center;
          transform: rotate(var(--angle)) translateY(-100px) rotate(var(--counter-angle));
        }
        .bcb-wheel-label small { display: block; font-size: 6px; }
        .bcb-wheel-art { position: absolute; z-index: 2; display: block; height: auto; object-fit: contain; pointer-events: none; }
        .bcb-wheel-sheep { top: 10%; left: 42%; width: 16%; }
        .bcb-wheel-note { width: 15%; }
        .bcb-wheel-note.one { top: 22%; right: 15%; transform: rotate(15deg); }
        .bcb-wheel-note.two { top: 44%; right: 7%; transform: rotate(70deg); }
        .bcb-wheel-note.three { right: 23%; bottom: 9%; transform: rotate(-14deg); }
        .bcb-wheel-note.four { top: 45%; left: 7%; transform: rotate(-70deg); }
        .bcb-wheel-go {
          position: absolute;
          top: 50%;
          left: 50%;
          display: flex;
          width: 36%;
          aspect-ratio: 1;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          transform: translate(-50%, -50%);
          border: 0;
          border-radius: 50%;
          background: transparent;
          color: #a8342d;
          font-weight: 900;
        }
        .bcb-wheel-go img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
        .bcb-wheel-go::before { position: absolute; z-index: 1; inset: 18%; border-radius: 50%; background: radial-gradient(circle at 38% 30%, #fff8d5, #f3d58c 95%); content: ""; }
        .bcb-wheel-go b, .bcb-wheel-go small { position: relative; z-index: 2; }
        .bcb-wheel-go b { font-size: clamp(12px, 3.6vw, 17px); line-height: .98; }
        .bcb-wheel-go small { color: #8d3a24; font-size: 7px; }
        .bcb-wheel-status { min-height: 16px; margin: 0; color: #e8f7ec; font-size: 12px; font-weight: 600; }
        .bcb-wheel-rules, .bcb-wheel-balance, .bcb-wheel-history {
          width: 100%;
          border: 1px solid #0f673720;
          border-radius: 13px;
          background: #fff;
          box-shadow: 0 2px 6px #00391e22;
        }
        .bcb-wheel-rules {
          position: relative;
          display: grid;
          min-height: 46px;
          place-items: center;
          padding: 8px 44px;
          font-size: 14px;
        }
        .bcb-wheel-help, .bcb-wheel-plus {
          position: absolute;
          right: 10px;
          display: grid;
          width: 24px;
          height: 24px;
          place-items: center;
          border-radius: 50%;
          background: #f47a13;
          color: #fff;
          font-weight: 800;
        }
        .bcb-wheel-balance {
          display: grid;
          min-height: 64px;
          grid-template-columns: 1fr 1fr 30px;
          align-items: center;
          gap: 8px;
          padding: 8px 10px 8px 14px;
        }
        .bcb-wheel-balance section { display: flex; flex-direction: column; gap: 3px; }
        .bcb-wheel-balance span { color: #737b73; font-size: 11px; }
        .bcb-wheel-balance strong { color: #58332b; font-size: clamp(15px, 4.5vw, 20px); }
        .bcb-wheel-balance section:nth-child(2) { align-items: center; }
        .bcb-wheel-plus { position: static; width: 26px; height: 26px; font-size: 21px; }
        .bcb-wheel-history { overflow: hidden; padding: 11px 14px 8px; }
        .bcb-wheel-history header { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .bcb-wheel-history h2 { margin: 0; font-size: 14px; }
        .bcb-wheel-history header span { border-radius: 10px; padding: 4px 7px; background: #fff2da; color: #a85b16; font-size: 8px; font-weight: 800; }
        .bcb-wheel-disclaimer { margin: 5px 0 7px; color: #737b73; font-size: 10px; }
        .bcb-wheel-history-window { height: 152px; overflow: hidden; }
        .bcb-wheel-history-track { animation: bcb-wheel-scroll 18s linear infinite; }
        .bcb-wheel-row { display: flex; min-height: 38px; align-items: center; justify-content: space-between; border-bottom: 1px solid #edf0ec; color: #5b625d; font-size: 13px; }
        .bcb-wheel-row strong { color: #278a52; }
        @keyframes bcb-wheel-scroll { to { transform: translateY(-50%); } }
        @media (prefers-reduced-motion: reduce) { .bcb-wheel-history-track { animation: none; } }
      `}</style>
      <div className="bcb-wheel-content">
        <div className="bcb-wheel-frame" aria-label="Roue de la fortune">
          <div className="bcb-wheel">
            {prizes.map((prize, index) => {
              const angle = (360 / prizes.length) * (index + 0.5);
              return (
                <span
                  className="bcb-wheel-label"
                  key={`${prize}-${index}`}
                  style={{
                    "--angle": `${angle}deg`,
                    "--counter-angle": `${-angle}deg`,
                  } as CSSProperties}
                >
                  {prize.toLocaleString("fr-FR")}
                  <small>FCFA</small>
                </span>
              );
            })}
            <img className="bcb-wheel-art bcb-wheel-sheep" src="/__mockup/images/fortune-wheel/reference-sheep-cutout.png" alt="" />
            <img className="bcb-wheel-art bcb-wheel-note one" src="/__mockup/images/fortune-wheel/reference-banknote-cutout.png" alt="" />
            <img className="bcb-wheel-art bcb-wheel-note two" src="/__mockup/images/fortune-wheel/reference-banknote-cutout.png" alt="" />
            <img className="bcb-wheel-art bcb-wheel-note three" src="/__mockup/images/fortune-wheel/reference-banknote-cutout.png" alt="" />
            <img className="bcb-wheel-art bcb-wheel-note four" src="/__mockup/images/fortune-wheel/reference-banknote-cutout.png" alt="" />
          </div>
          <div className="bcb-wheel-go">
            <img src="/__mockup/images/fortune-wheel/reference-go-button.png" alt="" />
            <b>JOUER</b><small>À LA ROUE</small>
          </div>
        </div>
        <p className="bcb-wheel-status">0 tour gratuit disponible</p>
        <div className="bcb-wheel-rules"><span>Règles du jeu</span><b className="bcb-wheel-help">?</b></div>
        <div className="bcb-wheel-balance">
          <section><span>Solde</span><strong>2 858 FCFA</strong></section>
          <section><span>Tours gratuits</span><strong>0</strong></section>
          <b className="bcb-wheel-plus">+</b>
        </div>
        <section className="bcb-wheel-history">
          <header><h2>Tirages récents</h2><span>EXEMPLES FICTIFS</span></header>
          <p className="bcb-wheel-disclaimer">Démonstration uniquement — aucun gain réel n’est affiché.</p>
          <div className="bcb-wheel-history-window">
            <div className="bcb-wheel-history-track">
              {[...examples, ...examples].map((amount, index) => (
                <div className="bcb-wheel-row" key={index}>
                  <span>Joueur fictif {String((index % examples.length) + 1).padStart(2, "0")}</span>
                  <strong>+ {amount.toLocaleString("fr-FR")} FCFA</strong>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
